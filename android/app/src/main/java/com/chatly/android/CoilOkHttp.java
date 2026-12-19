package com.chatly.android;

import coil3.network.NetworkFetcher;
import coil3.network.okhttp.OkHttpNetworkFetcher;
import okhttp3.Call;

public final class CoilOkHttp {
    private CoilOkHttp() {
    }

    public static NetworkFetcher.Factory factory(Call.Factory client) {
        return OkHttpNetworkFetcher.factory(client);
    }
}
