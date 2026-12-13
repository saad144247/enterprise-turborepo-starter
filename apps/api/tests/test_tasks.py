from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.session import Base, get_db
from app.main import app


def create_test_client() -> TestClient:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
        class_=Session,
    )
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_health_check() -> None:
    client = create_test_client()
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_task_crud_lifecycle() -> None:
    client = create_test_client()

    create_resp = client.post(
        "/api/v1/tasks",
        json={
            "title": "Validate shared schema",
            "description": "Ensure Zod and Pydantic align",
            "status": "todo",
            "priority": "high",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    task_id = created["id"]
    assert created["title"] == "Validate shared schema"
    assert created["priority"] == "high"

    list_resp = client.get("/api/v1/tasks")
    assert list_resp.status_code == 200
    listed = list_resp.json()
    assert listed["total"] == 1
    assert len(listed["items"]) == 1

    patch_resp = client.patch(
        f"/api/v1/tasks/{task_id}",
        json={"status": "done"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "done"

    delete_resp = client.delete(f"/api/v1/tasks/{task_id}")
    assert delete_resp.status_code == 204

    not_found_resp = client.delete(f"/api/v1/tasks/{task_id}")
    assert not_found_resp.status_code == 404