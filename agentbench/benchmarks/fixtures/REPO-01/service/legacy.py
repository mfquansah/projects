# Superseded by app.handle_request; nothing imports this module.
import csv


def handle_request_v1(raw_query):
    with open("service/data/orders.csv", newline="") as f:
        return str(sum(float(r["amount"]) for r in csv.DictReader(f)))
