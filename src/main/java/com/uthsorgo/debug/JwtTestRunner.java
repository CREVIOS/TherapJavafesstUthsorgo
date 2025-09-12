package com.uthsorgo.debug;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class JwtTestRunner implements ApplicationRunner {

    private final JwtManualTester jwtManualTester;
    @Value("${uthsorgo.debug.enable-manual-jwt-test:false}")
    private boolean enableManualJwtTest;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (enableManualJwtTest) {
            jwtManualTester.testJwtValidation();
        }
    }
}