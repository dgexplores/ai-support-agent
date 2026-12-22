"""Exercise scoring and LangSmith writes without sending traces to a hosted project."""
from unittest.mock import patch

from evaluation.quality import QUESTIONS, RunTree, evaluate


def fixture(query, top_k):
    assert top_k == 3
    return [{"source": dict(QUESTIONS)[query]}, {"source": "distractor"}]


with patch.object(RunTree, "post") as post, patch.object(RunTree, "patch") as update:
    correct = evaluate(fixture, True)
    assert post.call_count == update.call_count == len(QUESTIONS)
    assert all(r["precision"] == 0.5 and r["recall"] == 1 for r in correct)
    misses = evaluate(lambda *a, **kw: [])
    assert all(r["precision"] == r["recall"] == 0 for r in misses)
    assert post.call_count == len(QUESTIONS)
    print("Mixed relevance, empty results and opt-in tracing passed")
