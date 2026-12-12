package com.koupreng.backend.notification.infrastructure;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class VapidWebPushGatewayTest {
    @ParameterizedTest
    @ValueSource(strings = {"https://fcm.googleapis.com/wp/fixture_1",
        "https://updates.push.services.mozilla.com/wpush/v2/fixture_2", "https://web.push.apple.com/fixture_3"})
    void limitsDeliveryToKnownProviderDestinations(String endpoint) {
        assertThat(VapidWebPushGateway.providerEndpoint(endpoint).toString()).isEqualTo(endpoint);
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://fcm.googleapis.com/wp/test", "https://127.0.0.1/wp/test",
        "https://[::1]/wp/test", "https://169.254.169.254/latest/meta-data",
        "https://fcm.googleapis.com@fixture.test/wp/test", "https://fixture.test@fcm.googleapis.com/wp/test",
        "https://fcm.googleapis.com:444/wp/test", "https://fcm.googleapis.com.fixture.test/wp/test",
        "https://fcm.googleapis.com/wp/%2e%2e", "https://fcm.googleapis.com/wp/test?redirect=elsewhere"})
    void rejectsUnapprovedDestinationsWithoutNetworkAccess(String endpoint) {
        assertThatIllegalArgumentException().isThrownBy(() -> VapidWebPushGateway.providerEndpoint(endpoint));
    }
}
