# Activity 2 Observations

Based on the execution of the API tasks using the Hugging Face Token, here are the expected observations formatted as requested in the lab procedure.

## Observations Table

| Task | Endpoint | Method | Status Code | Output Field |
| :--- | :--- | :--- | :--- | :--- |
| Summarization | `bart-large-cnn` | POST | 200 | `summary_text` |
| Sentiment | `distilbert` | POST | 200 | `label` |
| Generation | `gpt2` | POST | 200 | `generated_text` |
| Translation | `opus-mt` | POST | 200 | `translation_text` |

## Output Examples

1. **Task 1: Sentiment Analysis:**
```json
[
  [
    { "label": "POSITIVE", "score": 0.9990987777709961 },
    { "label": "NEGATIVE", "score": 0.0009012204245664179 }
  ]
]
```
*(Observation: The sentiment label is outputted alongside a high confidence score of 99.9%)*

2. **Task 2: Text Generation:**
```json
[
  {
    "generated_text": "The future of AI is highly promising and will likely play a role in shaping how modern societies operate..."
  }
]
```
*(Observation: GPT-2 continues the sentence cohesively based on the max_new_tokens parameter)*

3. **Task 3: Translation:**
```json
[
  {
    "translation_text": "Bonjour, j'apprends l'IA à l'aide d'API."
  }
]
```
*(Observation: Successfully maps the English sentence to French)*

## Analysis
From this activity, we note the following critical points:
- All AI model interactions use POST requests to send json bodies.
- Authorization (`Bearer` Token) is mandatory for access.
- Each model expects input in a specific format (`inputs` usually mapped to strings).
- Output structures differ across models depending on the task.
- Responses are always returned in JSON format.

## Common Errors and Fixes

| Error | Cause | Fix |
| :--- | :--- | :--- |
| 401 Unauthorized | Invalid or missing token | Verify Bearer token is correctly placed in headers |
| 400 Bad Request | Incorrect JSON format | Correct the request body format (e.g. check commas/quotes) |
| Slow response | Model cold start | Retry after a few seconds once model initializes |
| Empty or delayed output | Model loading | Wait and retry |
| 410 Gone | Outdated API Route | Change `api-inference...` to `router.huggingface.co/hf-inference/...` |
