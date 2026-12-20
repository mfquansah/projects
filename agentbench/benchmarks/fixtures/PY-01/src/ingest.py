FIELDS = ["txn_id", "account_id", "amount", "currency", "timestamp"]


def validate_records(rows):
    raise NotImplementedError


def run(input_csv, out_dir):
    raise NotImplementedError
