# contracts/examples

Her dosya `contracts/schemas.py` içindeki bir modele uyar. Eşleme `backend/tests/test_api_contracts.py` içindedir.
Bu veriler yalnız geliştirmede ve testte kullanılır (`VITE_MOCK=1`), canlıda asla.

| Dosya | Model | Uç |
|---|---|---|
| session.json, session_student.json | SessionResponse | POST /api/auth/login, /api/auth/demo |
| state_placement.json, state.json, state_generating.json | StateResponse | POST /api/courses, placement, GET state |
| hint.json | HintResponse | POST /api/steps/{id}/hint |
| answer.json, answer_level_end.json | AnswerResponse | POST /api/steps/{id}/answer |
| trace.json | list[TraceItem] | GET /api/trace |
| profile.json, profile_empty.json | ProfileResponse | GET /api/me/profile, PATCH /api/me |
| health.json | HealthResponse | GET /api/health |
| error_trace_403.json | ErrorResponse | GET /api/trace (student) |
| draft.json | StepDraft | Designer -> Verifier |
| verified_step.json | VerifiedStep | Verifier -> API, yedek |
