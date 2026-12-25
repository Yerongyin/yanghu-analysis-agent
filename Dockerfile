FROM python:3.12-slim
WORKDIR /srv/s5
COPY backend/requirements.txt /tmp/requirements.txt
RUN python -m pip install --no-cache-dir -r /tmp/requirements.txt
COPY backend ./backend
RUN mkdir /state && chown 10001 /state
ENV BRIDGE_STATE=/state
COPY ui/dist ./ui/dist
ENV PYTHONDONTWRITEBYTECODE=1 YANGHU_DB=/data/yanghu.db
USER 10001
CMD ["python","-m","uvicorn","backend.app:app","--host","0.0.0.0","--port","8010"]
