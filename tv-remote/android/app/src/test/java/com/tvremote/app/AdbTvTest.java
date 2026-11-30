package com.tvremote.app;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class AdbTvTest {
    @Test public void splitsHostAndPort() {
        assertArrayEquals(new String[]{"192.168.0.118", "5555"}, AdbTv.split("192.168.0.118"));
        assertArrayEquals(new String[]{"192.168.0.118", "5877"}, AdbTv.split("192.168.0.118:5877"));
    }

    @Test public void inputTextIsAsciiAndShellSafe() {
        assertEquals("Sta%sje%sDodo%s9%s%sx", AdbTv.asciiForInput("Šta je Đođo 9 & x"));
        assertEquals("abc", AdbTv.asciiForInput("a;b`c$"));
    }

    @Test public void quotesForTheDeviceShell() {
        assertEquals("'netflix://'", AdbTv.quote("netflix://"));
        assertEquals("'it'\\''s'", AdbTv.quote("it's"));
    }
}
