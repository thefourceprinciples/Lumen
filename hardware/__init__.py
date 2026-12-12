"""Hardware input validation, fail-safe dispatch, and serial bridging."""

__all__ = ["ESP32SerialBridge"]


def __getattr__(name: str):
    if name == "ESP32SerialBridge":
        from hardware.serial_bridge import ESP32SerialBridge

        return ESP32SerialBridge
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
