# Simulation Engine — contract v1

Phase4 (D24) bổ sung v1 của protist-observation, cell-comparison, stem-water-transport, starch-digestion, lung-ventilation, mitosis-model, dna-complement. Danh sách3 ở mục A là nền Phase1–3 được giữ nguyên; không thay semantics/state của các lab cũ. Chi tiết mới ở GRADE06–09, cùng registry/transport/score/fixture contract bên dưới.

## A. State, action, reducer

Tên chính thức của experiment: `onion-epidermis`, `photosynthesis-light`, `seed-germination`; version số nguyên `1`. ID ở contract này là experiment slug công khai; ObjectId nội bộ MongoDB không đi vào reducer. ID và version ổn định, không dùng tên tiếng Việt làm key. Spec từng thí nghiệm là nguồn chuẩn về data và luật.

```json
{
  "experiment_id": "onion-epidermis",
  "version": 1,
  "status": "active",
  "data": {"step": 0, "objective": null, "focused": false}
}
```

- State JSON có đúng bốn field ở trên; `status`: `active` hoặc `completed`. `data` được định nghĩa riêng. Không chứa DOM, thời gian hiện tại, điểm hay thông tin user.
- Action JSON: `{"type":"use_tool","params":{"tool":"forceps","target":"onion"}}`. `params` là object bắt buộc (rỗng nếu không có tham số). Không chứa `seq` trong domain reducer; HTTP envelope thêm seq.
- Kết quả: `{"accepted":true,"feedback_code":"OK","state":{...}}`. Code chung `OK`, `COMPLETED`, `ALREADY_COMPLETED`; code lỗi domain riêng theo experiment.
- JS `initialState(experimentId, version=1)` và `reduce(state, action)`; Python `initial_state(experiment_id, version=1)` và `reduce(state, action)`. Registry theo experiment/version. Mỗi module có hàm initial + reduce riêng. Hai ngôn ngữ cùng semantics; không thay đổi input, output JSON deep-equal, không dùng random/clock/DOM/DB.
- Malformed (unknown type, thiếu/thừa field, sai kiểu, giá trị enum ngoài danh sách): lỗi validation `INVALID_ACTION`, JS Error có `code`, Python ValueError subclass có `code`. Không tạo domain result; HTTP 400, không log. Không ép kiểu `"50"` thành `50`; Python bool không phải int hợp lệ. ID/version không được hỗ trợ là `UNSUPPORTED_EXPERIMENT`.
- Domain rejection (đúng schema nhưng sai trạng thái/quy trình): `accepted:false`, state deep-equal input, feedback code riêng. Không ném exception. Sau completed, action hợp lệ về schema trả `ALREADY_COMPLETED`, state giữ nguyên. HTTP chặn action mới trên attempt đã completed (409), replay seq cũ vẫn cho phép.
- Chỉ khi điều kiện hoàn thành đúng mới chuyển `status` thành `completed`. Không `reset` trong reducer; reset guest tạo state mới, student tạo attempt mới; giữ lịch sử attempt cũ.

## B. Lab controller và transport

`createLocalTransport(experimentId, version)` và `createHttpTransport(attemptId)` cung cấp async:

- `getSnapshot() -> {state, score, last_seq, rejected_count}`. Local score dùng công thức tương tự chỉ để minh họa (UI ghi "không lưu điểm"); active score `null`.
- `dispatch(action) -> {accepted, feedback_code, state, score, last_seq, rejected_count}`. Local kiểm tra schema, áp reducer, tăng sequence cả khi domain reject. Http gửi `{seq:last_seq+1, action}`, nhận snapshot server authoritative. Không tự tăng score/state khi lỗi HTTP.
- `dispose()` hủy request/animation của view nếu có, không sửa server. UI chỉ cho một dispatch đang chờ; khi network timeout retry cùng seq + action, không tự thay seq; nếu 409 xung đột, fetch snapshot và báo người dùng, không tự submit lại action mới.

`lab.js` dùng controller chung, render experiment-specific view với `mount(container, context)` trả `{render(snapshot), destroy()}`. Context có `dispatch(action)`; view không gọi Flask trực tiếp. Feedback code → câu tiếng Việt trong view/common mapping, không hiển thị stack trace. Khi route đổi, cleanup timers/listeners/chart/canvas.

## C. Logging, scoring và hoàn thành

Student bắt đầu attempt mới server-side. Mỗi action domain hợp lệ schema được xử lý trong MongoDB multi-document transaction + CAS last_seq (chi tiết 04-DATABASE D2/D3): kiểm tra owner và trạng thái, check sequence, reducer, action log, update attempt. Sequence bắt đầu 1, tăng cả reject. `rejected_count` = số domain rejection; validation, lỗi HTTP và replay không phạt điểm. `score = max(0, 100 - 5 * rejected_count)` chỉ khi completed, otherwise null. Không tính thời gian, hints hay kết luận vào điểm. Điểm quy trình và điểm quiz riêng.

Log gồm action+params, accepted, feedback code, thời gian UTC, response snapshot để retry idempotent. Không lưu dữ liệu cá nhân trong params. Exact replay cùng seq và action trả đúng response đã lưu; seq cũ khác payload hoặc nhảy seq trả 409 `SEQUENCE_CONFLICT`. Với completed, exact replay vẫn hoạt động; action mới 409 `ATTEMPT_COMPLETED`.

## D. Fixture parity

`tests/fixtures/simulation/<experiment_id>.json` là mảng test case:

```json
[
  {
    "name": "wrong tool does not mutate",
    "experiment_id": "onion-epidermis",
    "version": 1,
    "actions": [
      {
        "action": {"type":"use_tool","params":{"tool":"dropper","target":"slide"}},
        "expected": {"accepted":false,"feedback_code":"WRONG_TOOL_TARGET","state":{"experiment_id":"onion-epidermis","version":1,"status":"active","data":{"step":0,"objective":null,"focused":false}}}
      }
    ]
  }
]
```

Mỗi case bắt đầu fresh initial state; mỗi expected là full JSON result sau action. Case invalid schema dùng `expected_error:"INVALID_ACTION"` thay `expected`, state giữ nguyên. Test JS/Python đọc cùng fixture, deep equal từng result, kiểm tra không mutate và tính deterministic. Từng experiment tối thiểu: happy path completion, wrong action/order, boundary, after completion, invalid schema. Fixture phải do test author viết từ spec, không generate từ reducer đang test. Không thay expected tùy ý để qua test.
