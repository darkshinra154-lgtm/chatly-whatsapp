/**
 * 1-to-1 voice/video calls with WebRTC. Socket.IO is only used for signaling;
 * audio/video travels directly between the two browsers (or through a TURN server if configured).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSocket } from './SocketContext';
import { useUI } from './UIContext';
import { callApi } from '../services/api';
import { emitAck } from '../services/socket';
import { startRinging } from '../utils/sound';
import { t } from '../i18n';

const CallContext = createContext(null);
const IDLE = { status: 'idle' };

const END_MESSAGES = () => ({
  rejected: t('callErr.declined'),
  missed: t('callErr.noAnswer'),
  busy: t('callErr.busy'),
  'answered-elsewhere': null,
});

async function getMedia(type) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(window.isSecureContext ? t('callErr.unsupported') : t('callErr.https'));
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: type === 'video' ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
  } catch (err) {
    if (err.name === 'NotAllowedError') throw new Error(t('callErr.permissionDenied'), { cause: err });
    if (err.name === 'NotFoundError') throw new Error(type === 'video' ? t('callErr.noDevice') : t('callErr.noMic'), { cause: err });
    throw new Error(t('callErr.accessFailed'), { cause: err });
  }
}

export function CallProvider({ children }) {
  const { socket } = useSocket();
  const ui = useUI();
  const [call, setCall] = useState(IDLE);
  const callRef = useRef(IDLE);
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const pendingIce = useRef([]);
  const iceConfig = useRef(null);
  const stopRing = useRef(null);
  const disconnectTimer = useRef(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const update = useCallback((patch) => {
    callRef.current = typeof patch === 'function' ? patch(callRef.current) : { ...callRef.current, ...patch };
    setCall(callRef.current);
  }, []);

  const ring = (kind) => {
    stopRing.current?.();
    stopRing.current = kind ? startRinging(kind) : null;
  };

  const cleanup = useCallback(
    (message) => {
      ring(null);
      clearTimeout(disconnectTimer.current);
      pcRef.current?.close();
      pcRef.current = null;
      localRef.current?.getTracks().forEach((t) => t.stop());
      localRef.current = null;
      remoteRef.current = null;
      pendingIce.current = [];
      setLocalStream(null);
      setRemoteStream(null);
      if (message) {
        update({ status: 'ended', endMessage: message });
        setTimeout(() => callRef.current.status === 'ended' && update(IDLE), 1800);
      } else update(IDLE);
    },
    [update]
  );

  const getIceServers = async () => {
    if (!iceConfig.current) {
      try {
        iceConfig.current = await callApi.config();
      } catch {
        iceConfig.current = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
      }
    }
    return iceConfig.current.iceServers;
  };

  const createPeer = async (callId) => {
    const pc = new RTCPeerConnection({ iceServers: await getIceServers() });
    pcRef.current = pc;
    localRef.current?.getTracks().forEach((t) => pc.addTrack(t, localRef.current));
    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('call:ice-candidate', { callId, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      remoteRef.current = stream;
      setRemoteStream(stream);
    };
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') {
        clearTimeout(disconnectTimer.current);
        if (callRef.current.status !== 'active') update({ status: 'active', connectedAt: Date.now() });
        else update({ reconnecting: false });
      } else if (st === 'disconnected') {
        update({ reconnecting: true });
        clearTimeout(disconnectTimer.current);
        disconnectTimer.current = setTimeout(() => hangUp(t('callErr.connectionLost')), 10000);
      } else if (st === 'failed') {
        hangUp(iceConfig.current?.turnConfigured ? t('callErr.connectionFailed') : t('callErr.needTurn'));
      }
    };
    return pc;
  };

  const flushIce = async () => {
    const pc = pcRef.current;
    if (!pc?.remoteDescription) return;
    for (const c of pendingIce.current.splice(0)) await pc.addIceCandidate(c).catch(() => {});
  };

  // ---------- outgoing ----------
  const startCall = useCallback(
    async (conversation, type) => {
      if (callRef.current.status !== 'idle' && callRef.current.status !== 'ended') return ui.error(t('callErr.alreadyInCall'));
      const peer = conversation.participants.find((p) => p.id === conversation.otherUserId) || { name: conversation.name, avatar: conversation.avatar };
      update({ status: 'preparing', type, peer, conversationId: conversation.id, direction: 'outgoing', muted: false, cameraOff: false, remoteMedia: { audio: true, video: type === 'video' } });
      try {
        const stream = await getMedia(type);
        localRef.current = stream;
        setLocalStream(stream);
        const res = await emitAck(socket, 'call:initiate', { conversationId: conversation.id, type });
        if (callRef.current.status !== 'preparing') {
          socket.emit('call:end', { callId: res.callId }); // cancelled while starting
          return;
        }
        update({ status: 'ringing', callId: res.callId });
        ring('outgoing');
      } catch (err) {
        cleanup(err.message);
      }
    },
    [socket, ui, update, cleanup]
  );

  // ---------- incoming ----------
  const acceptCall = useCallback(async () => {
    const c = callRef.current;
    if (c.status !== 'incoming') return;
    ring(null);
    update({ status: 'connecting' });
    try {
      const stream = await getMedia(c.type);
      localRef.current = stream;
      setLocalStream(stream);
      await createPeer(c.callId); // must exist before the caller's offer arrives
      await emitAck(socket, 'call:accept', { callId: c.callId });
    } catch (err) {
      socket.emit('call:reject', { callId: c.callId });
      cleanup(err.message);
    }
  }, [socket, update, cleanup]); // eslint-disable-line react-hooks/exhaustive-deps

  const rejectCall = useCallback(() => {
    const c = callRef.current;
    if (c.callId) socket.emit('call:reject', { callId: c.callId });
    cleanup();
  }, [socket, cleanup]);

  const hangUp = useCallback(
    (message) => {
      const c = callRef.current;
      if (c.callId) socket?.emit('call:end', { callId: c.callId });
      cleanup(typeof message === 'string' ? message : c.connectedAt ? t('callErr.ended') : null);
    },
    [socket, cleanup]
  );

  // ---------- controls ----------
  const sendMediaState = (muted, cameraOff) => {
    const c = callRef.current;
    if (c.callId && pcRef.current) socket.emit('call:media-state', { callId: c.callId, audio: !muted, video: c.type === 'video' && !cameraOff });
  };
  const toggleMute = useCallback(() => {
    const muted = !callRef.current.muted;
    localRef.current?.getAudioTracks().forEach((t) => (t.enabled = !muted));
    update({ muted });
    sendMediaState(muted, callRef.current.cameraOff);
  }, [update]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleCamera = useCallback(() => {
    const cameraOff = !callRef.current.cameraOff;
    localRef.current?.getVideoTracks().forEach((t) => (t.enabled = !cameraOff));
    update({ cameraOff });
    sendMediaState(callRef.current.muted, cameraOff);
  }, [update]); // eslint-disable-line react-hooks/exhaustive-deps
  const switchCamera = useCallback(async () => {
    const current = localRef.current?.getVideoTracks()[0];
    if (!current) return;
    const facing = current.getSettings().facingMode === 'environment' ? 'user' : 'environment';
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      let constraints = { facingMode: { exact: facing } };
      if (devices.length > 1 && !current.getSettings().facingMode) {
        const idx = devices.findIndex((d) => d.deviceId === current.getSettings().deviceId);
        constraints = { deviceId: { exact: devices[(idx + 1) % devices.length].deviceId } };
      }
      const fresh = await navigator.mediaDevices.getUserMedia({ video: constraints });
      const track = fresh.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      await sender?.replaceTrack(track);
      current.stop();
      localRef.current.removeTrack(current);
      localRef.current.addTrack(track);
      setLocalStream(new MediaStream(localRef.current.getTracks()));
    } catch {
      ui.error(t('callErr.switchFailed'));
    }
  }, [ui]);

  // ---------- signaling events ----------
  useEffect(() => {
    if (!socket) return undefined;
    const handlers = {
      'call:incoming': (data) => {
        if (callRef.current.status !== 'idle' && callRef.current.status !== 'ended') return; // server already prevents double calls
        update({ status: 'incoming', callId: data.callId, type: data.type, peer: data.caller, conversationId: data.conversationId, direction: 'incoming', muted: false, cameraOff: false, remoteMedia: { audio: true, video: data.type === 'video' } });
        ring('incoming');
        if (document.visibilityState === 'hidden' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            const n = new Notification(t('callErr.incoming', { kind: data.type === 'video' ? t('callErr.video') : t('callErr.voice') }), { body: data.caller.name, tag: data.callId, icon: '/favicon.svg', requireInteraction: true });
            n.onclick = () => window.focus();
          } catch {
            /* ignore */
          }
        }
      },
      'call:accept': async ({ callId }) => {
        if (callRef.current.callId !== callId) return;
        ring(null);
        update({ status: 'connecting' });
        try {
          const pc = await createPeer(callId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('call:offer', { callId, sdp: { type: offer.type, sdp: offer.sdp } });
        } catch {
          hangUp(t('callErr.startFailed'));
        }
      },
      'call:offer': async ({ callId, sdp }) => {
        const pc = pcRef.current;
        if (callRef.current.callId !== callId || !pc) return;
        await pc.setRemoteDescription(sdp);
        await flushIce();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', { callId, sdp: { type: answer.type, sdp: answer.sdp } });
      },
      'call:answer': async ({ callId, sdp }) => {
        const pc = pcRef.current;
        if (callRef.current.callId !== callId || !pc) return;
        await pc.setRemoteDescription(sdp);
        await flushIce();
      },
      'call:ice-candidate': async ({ callId, candidate }) => {
        if (callRef.current.callId !== callId) return;
        const pc = pcRef.current;
        if (pc?.remoteDescription) await pc.addIceCandidate(candidate).catch(() => {});
        else pendingIce.current.push(candidate);
      },
      'call:media-state': ({ callId, audio, video }) => {
        if (callRef.current.callId === callId) update({ remoteMedia: { audio, video } });
      },
      'call:end': ({ callId, status, reason }) => {
        if (callRef.current.callId !== callId) return;
        const c = callRef.current;
        let msg = c.connectedAt ? t('callErr.ended') : END_MESSAGES()[reason] ?? END_MESSAGES()[status] ?? t('callErr.ended');
        if (c.direction === 'incoming' && !c.connectedAt && reason !== 'answered-elsewhere') msg = t('callErr.missed');
        if (reason === 'answered-elsewhere') msg = null;
        if (reason === 'disconnected' && c.connectedAt) msg = t('callErr.connectionLost');
        cleanup(msg);
      },
    };
    for (const [e, h] of Object.entries(handlers)) socket.on(e, h);
    return () => {
      for (const [e, h] of Object.entries(handlers)) socket.off(e, h);
    };
  }, [socket, update, cleanup, hangUp]); // eslint-disable-line react-hooks/exhaustive-deps

  // End the call if the page is closed
  useEffect(() => {
    const onUnload = () => callRef.current.callId && socket?.emit('call:end', { callId: callRef.current.callId });
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [socket]);

  const value = useMemo(
    () => ({ call, localStream, remoteStream, startCall, acceptCall, rejectCall, hangUp, toggleMute, toggleCamera, switchCamera }),
    [call, localStream, remoteStream, startCall, acceptCall, rejectCall, hangUp, toggleMute, toggleCamera, switchCamera]
  );
  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCall = () => useContext(CallContext);
