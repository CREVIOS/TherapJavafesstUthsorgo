import logging

import uvicorn
from granian import Granian
from granian.constants import Interfaces, Loops

from application import create_app
from config import settings


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = create_app()


def run_server():
    if settings.use_granian:
        try:
            interface_value = getattr(Interfaces, settings.granian_interface.upper(), Interfaces.ASGI)

            loop_value = None
            for option in ("AUTO", "ASYNCIO", "UVLOOP"):
                if hasattr(Loops, option) and settings.granian_loop.upper() == option:
                    loop_value = getattr(Loops, option)
                    break
            if loop_value is None and hasattr(Loops, "AUTO"):
                loop_value = Loops.AUTO

            kwargs = {
                "address": settings.host,
                "port": settings.port,
                "workers": settings.granian_workers,
                "interface": interface_value,
                "log_level": settings.log_level,
            }
            if loop_value is not None:
                kwargs["loop"] = loop_value

            Granian("main:app", **kwargs).serve()
            return
        except Exception as e:
            logger.error(f"Granian failed: {e}. Falling back to Uvicorn...")

    uvicorn.run(
        "main:app",
        host=settings.host, 
        port=settings.port,
        reload=settings.reload,
        log_level=settings.log_level,
    )


if __name__ == "__main__":
    run_server()


