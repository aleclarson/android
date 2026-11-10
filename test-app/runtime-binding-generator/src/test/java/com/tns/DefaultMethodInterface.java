package com.tns;

public interface DefaultMethodInterface extends BaseDefaultMethodInterface {
    void onAbstractEvent();

    default void onDefaultEvent(int value) {
    }

    default void onUnsuppliedEvent() {
    }
}
