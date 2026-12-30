"""Constants for the local IO-Link integration."""

DOMAIN = "iolink_master"
MODELS = {"AL1350": 4, "AL1351": 4, "AL1352": 8, "AL1353": 8}
PLATFORMS = ["sensor", "binary_sensor", "number", "select", "switch"]
STATIC_URL = "/iolink_master_static"
DEFAULT_INTERVAL = 2
PORT_PROPERTIES = ("productname", "vendorid", "deviceid", "serial", "status", "applicationspecifictag")
VALIDATION_PROPERTIES = ("validation_datastorage_mode", "validation_vendorid", "validation_deviceid")
# The master does not report which Ethernet socket is in use.
DEFAULT_LAN_PORTS = ["X21"]
MASTER_DIAGNOSTIC_PATHS = (
    "/processdatamaster/temperature",
    "/processdatamaster/voltage",
    "/processdatamaster/current",
    "/processdatamaster/supervisionstatus",
)


def port_path(port: int, name: str) -> str:
    return f"/iolinkmaster/port[{port}]/iolinkdevice/{name}"
