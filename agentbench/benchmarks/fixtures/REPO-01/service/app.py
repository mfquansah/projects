from . import formatters, queries, router


def handle_request(raw_query):
    params = router.parse_request(raw_query)
    result = queries.run_metric(params["metric"], params["days"])
    return formatters.to_json(result)
