"""Evaluate document retrieval against synthetic policy questions."""
import json
import os
import tempfile
from pathlib import Path

from langsmith.run_trees import RunTree
from ragas import SingleTurnSample
from ragas.metrics import IDBasedContextPrecision, IDBasedContextRecall

QUESTIONS = [
    ("How long to return an item?", "01-returns-policy-current.md"),
    ("What is the TrailPlus membership return window?", "09-trailplus-membership.md"),
    ("Do you ship internationally?", "06-international-shipping.md"),
    ("How does the warranty work?", "07-warranty.md"),
    ("Can I change or cancel an order?", "08-order-changes-and-cancellations.md"),
]


def evaluate(retrieve, upload=False):
    report = []
    for query, target in QUESTIONS:
        run = RunTree(name="Policy retrieval", run_type="retriever", inputs={"query": query})
        if upload:
            run.post()
        ids = list(dict.fromkeys(p["source"] for p in retrieve(query, top_k=3)))
        sample = SingleTurnSample(retrieved_context_ids=ids, reference_context_ids=[target])
        scores = {"recall": IDBasedContextRecall().single_turn_score(sample),
                  "precision": IDBasedContextPrecision().single_turn_score(sample) if ids else 0.0}
        run.end(outputs={"sources": ids, **scores})
        if upload:
            run.patch()
        report.append({"query": query, "reference": target, "sources": ids,
                       "trace": str(run.id), **scores})
    return report


if __name__ == "__main__":
    upload = os.getenv("PUBLISH_POLICY_TRACES") == "1"
    if upload and not os.getenv("LANGSMITH_API_KEY"):
        raise SystemExit("Set LANGSMITH_API_KEY to publish traces")
    with tempfile.TemporaryDirectory() as db:
        os.environ["CHROMA_DIR"] = db
        from src.knowledge_base.indexer import KnowledgeBaseIndexer
        from src.knowledge_base.retriever import KnowledgeRetriever
        KnowledgeBaseIndexer().index_all_documents()
        rows = evaluate(KnowledgeRetriever().retrieve, upload)
        if not any(r["sources"] for r in rows):
            raise RuntimeError("Index empty")
        Path("interviewer-demo/quality.json").write_text(json.dumps(rows, indent=2))
        print([(r["recall"], r["precision"]) for r in rows])
