# service-ml

## Run
```bash
uvicorn service-ml.app:app --host 0.0.0.0 --port 8001
```

## Train (daily cron suggestion)
```bash
python -m service-ml.train
python -m service-ml.eval
```
