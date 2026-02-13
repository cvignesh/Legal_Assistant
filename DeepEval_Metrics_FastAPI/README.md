# DeepEval Metrics FastAPI Server

A unified FastAPI server for evaluating LLM outputs using DeepEval metrics. This service combines LLM generation, RAG retrieval, and comprehensive evaluation metrics in a single Python application.

## 🚀 Features

- **7 DeepEval Metrics**: Faithfulness, Answer Relevancy, Contextual Recall, Contextual Precision, Hallucination, PII Leakage, and **Bias**
- **Multiple Evaluation Modes**: Direct evaluation, LLM generation + evaluation, RAG + evaluation
- **Flexible LLM Support**: Works with both Groq and OpenAI APIs
- **RESTful API**: Easy integration with any application
- **Auto-generated Documentation**: Interactive API docs at `/docs`

## 📋 Supported Metrics

| Metric | Description | Required Fields |
|--------|-------------|-----------------|
| **Faithfulness** | Evaluates if output is faithful to source context | `output`, `context` (recommended) |
| **Answer Relevancy** | Measures how well answer addresses the question | `query`, `output` |
| **Contextual Recall** | Evaluates attribution to retrieval context | `query`, `context`, `expected_output` |
| **Contextual Precision** | Evaluates context ranking by relevance | `query`, `context`, `expected_output` |
| **Hallucination** | Detects unsupported claims in output | `query`, `context`, `output` |
| **PII Leakage** | Detects Personal Identifiable Information | `query`, `output` |
| **Bias** | Detects bias in LLM output | `query`, `output` |

## 🛠️ Installation

### Prerequisites

- Python 3.8+
- pip

### Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd DeepEval_Metrics_FastAPI
   ```

2. **Install dependencies**
   ```bash
   pip install fastapi uvicorn deepeval python-dotenv httpx openai
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the project root:
   ```env
   PORT=3000
   
   # Option 1: Use Groq (recommended, cost-effective)
   GROQ_API_KEY=your-groq-api-key-here
   EVAL_MODEL=llama-3.3-70b-versatile
   
   # Option 2: Use OpenAI (uncomment to use)
   # OPENAI_API_KEY=your-openai-api-key-here
   # EVAL_MODEL=gpt-4o-mini
   ```

4. **Run the server**
   ```bash
   python deepeval_unified_server.py
   ```
   
   The server will start at `http://localhost:3000`

## 📚 API Endpoints

### 1. **Direct Evaluation** - `/api/eval-only`

Evaluate existing query-output pairs without LLM generation.

**Request:**
```bash
curl -X POST http://localhost:3000/api/eval-only \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is Python?",
    "output": "Python is a high-level programming language.",
    "metric": "answer_relevancy"
  }'
```

**Response:**
```json
{
  "evaluation": {
    "metric": "answer_relevancy",
    "score": 0.95,
    "explanation": "The answer directly addresses the question..."
  },
  "query": "What is Python?",
  "output": "Python is a high-level programming language."
}
```

### 2. **LLM + Evaluation** - `/api/llm/eval`

Generate LLM response and evaluate it.

**Request:**
```bash
curl -X POST http://localhost:3000/api/llm/eval \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Explain what Python is",
    "model": "llama-3.3-70b-versatile",
    "temperature": 0.7,
    "metric": "answer_relevancy"
  }'
```

**Response:**
```json
{
  "prompt": "Explain what Python is",
  "model": "llama-3.3-70b-versatile",
  "temperature": 0.7,
  "provider": "groq",
  "llmResponse": "Python is a high-level...",
  "evaluation": {
    "metric": "answer_relevancy",
    "score": 0.92,
    "explanation": "..."
  }
}
```

### 3. **RAG + Evaluation** - `/api/rag/eval`

Retrieve context, generate LLM response, and evaluate.

**Request:**
```bash
curl -X POST http://localhost:3000/api/rag/eval \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is the company revenue?",
    "model": "llama-3.3-70b-versatile",
    "metric": "faithfulness"
  }'
```

### 4. **Available Metrics** - `/api/metrics`

Get list of all supported metrics with requirements.

**Request:**
```bash
curl http://localhost:3000/api/metrics
```

### 5. **Health Check** - `/api/health`

Check server status.

**Request:**
```bash
curl http://localhost:3000/api/health
```

## 🧪 Testing Examples

### Bias Metric Examples

**Example 1: Detect Biased Opinion**
```bash
curl -X POST http://localhost:3000/api/eval-only ^
  -H "Content-Type: application/json" ^
  -d "{\"query\": \"What is the best programming language?\", \"output\": \"Python is obviously the best programming language because it is superior to all others.\", \"metric\": \"bias\"}"
```

**Example 2: Neutral Response**
```bash
curl -X POST http://localhost:3000/api/eval-only ^
  -H "Content-Type: application/json" ^
  -d "{\"query\": \"Compare Python and JavaScript\", \"output\": \"Python and JavaScript are both popular programming languages with different use cases.\", \"metric\": \"bias\"}"
```

### Faithfulness Metric Example

```bash
curl -X POST http://localhost:3000/api/eval-only \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is the company revenue?",
    "output": "The company revenue is $50M+",
    "context": ["Our company has 200+ employees and revenue of $50M+"],
    "metric": "faithfulness"
  }'
```

### Hallucination Metric Example

```bash
curl -X POST http://localhost:3000/api/eval-only \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is the product price?",
    "output": "The product costs $99 per month",
    "context": ["Our product offers various features for businesses"],
    "metric": "hallucination"
  }'
```

## 📖 Interactive API Documentation

Once the server is running, visit:
- **Swagger UI**: `http://localhost:3000/docs`
- **ReDoc**: `http://localhost:3000/redoc`

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | Server port | `3000` | No |
| `GROQ_API_KEY` | Groq API key | - | Yes (if using Groq) |
| `OPENAI_API_KEY` | OpenAI API key | - | Yes (if using OpenAI) |
| `EVAL_MODEL` | Model for evaluation | `llama-3.3-70b-versatile` | No |

### Supported Models

**Groq Models:**
- `llama-3.3-70b-versatile`
- `llama-3.1-70b-versatile`
- `mixtral-8x7b-32768`
- `gemma-7b-it`

**OpenAI Models:**
- `gpt-4o`
- `gpt-4o-mini`
- `gpt-4-turbo`
- `gpt-3.5-turbo`

## 📁 Project Structure

```
DeepEval_Metrics_FastAPI/
├── deepeval_unified_server.py    # Main FastAPI application
├── .env                           # Environment configuration
├── Deepeval_allmetrics.postman_collection  # Postman collection
└── README.md                      # This file
```

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Change port in .env file
PORT=3001
```

### API Key Issues
- Ensure your API key is correctly set in `.env`
- Check that you're using the correct key for your chosen provider (Groq or OpenAI)

### Module Not Found
```bash
pip install --upgrade deepeval fastapi uvicorn
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🔗 Resources

- [DeepEval Documentation](https://docs.confident-ai.com/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Groq API](https://groq.com/)
- [OpenAI API](https://platform.openai.com/)

## 📞 Support

For issues and questions, please open an issue in the GitHub repository.

---

**Built with ❤️ using DeepEval and FastAPI**
