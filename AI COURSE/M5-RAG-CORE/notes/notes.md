
# Module 5: Embeddings, Vector Search & RAG Core

> **Tech Stack:** JavaScript / TypeScript, Node.js, PostgreSQL, pgvector  
> **Goal:** Understand and build a complete Retrieval-Augmented Generation (RAG) application.

---

# 1. Retrieval-Augmented Generation (RAG)

## What is RAG?

RAG stands for Retrieval-Augmented Generation.

It is a technique that allows an LLM to answer questions using external information retrieved from documents, databases, or other knowledge sources.

Normally, an LLM generates answers using its learned training knowledge and the context provided in the prompt.

However, an LLM:
- Doesn't automatically know our private documents.
- May have outdated training knowledge.
- Can hallucinate when it doesn't know an answer.
- Cannot automatically access newly uploaded documents.

RAG solves this by retrieving relevant information from an external knowledge source and providing it to the LLM before generating an answer.

## How RAG Works

RAG consists of two major processes:

### A. Indexing / Ingestion Phase

This happens when documents are uploaded.

1. Load documents.
2. Extract text.
3. Clean extracted text.
4. Split text into smaller chunks.
5. Generate embeddings for each chunk.
6. Store chunks and embeddings in a vector database.

### B. Retrieval / Generation Phase

This happens when a user asks a question.

1. Receive the user's question.
2. Convert the question into an embedding.
3. Search for similar vectors in the vector database.
4. Retrieve the most relevant chunks.
5. Pass the retrieved chunks and question to the LLM.
6. Generate an answer using the retrieved context.

**Important:** The LLM doesn't directly search the vector database. Our application performs retrieval and passes the retrieved information to the LLM.

## RAG Architecture

```text
                 DOCUMENT INGESTION

       PDF / DOCX / TXT / Other Documents
                       |
                       v
                Document Parser
                       |
                       v
                  Text Cleaning
                       |
                       v
                    Chunking
                       |
                       v
                Embedding Model
                       |
                       v
             PostgreSQL + pgvector
                       |
                       |
                       v
                 USER QUERY

                 User Question
                       |
                       v
                Query Embedding
                       |
                       v
                 Vector Search
                       |
                       v
                 Retrieve Chunks
                       |
                       v
                   Reranking
                       |
                       v
                  Relevant Context
                       |
                       v
                       LLM
                       |
                       v
               Answer + Citations
```

---

# 2. Embeddings and Similarity

## 2.1 What Are Embeddings?

An embedding is a numerical representation of data, such as text, images, or audio, in the form of a vector (an array of numbers).

Embedding models convert text into vectors so computers can compare semantic meaning.

Example:

```text
"I love programming"
"I enjoy writing code"
"I like eating pizza"
```

An embedding model converts these sentences into numerical vectors.

Illustrative example:

```javascript
const vector1 = [0.21, 0.84, 0.35, 0.62];
const vector2 = [0.23, 0.81, 0.38, 0.60];
const vector3 = [0.91, 0.12, 0.75, 0.19];
```

The first two vectors are relatively similar because their sentences have similar meanings.

The third vector represents a different meaning.

*These numbers are illustrative, not actual model outputs.*

## 2.2 How Are Embeddings Generated?

1. Provide text to an embedding model.
2. The model processes the text.
3. It generates a numerical vector.
4. Store that vector for future similarity searches.

Example using JavaScript and Google's GenAI SDK:

```javascript
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY,
});

const response = await ai.models.embedContent({
  model: "gemini-embedding-001",
  contents: "I love programming",
});

const embedding = response.embeddings[0].values;

console.log(embedding);
```

The output is an array of floating-point numbers.

## 2.3 Important Embedding Terminology

| Term | Meaning |
|---|---|
| Embedding model | Model that converts data into vectors |
| Vector | Array of numerical values |
| Dimensions | Number of values in a vector |
| Semantic similarity | Similarity in meaning |
| Embedding space | Numerical space where vectors are represented |

For example, an embedding model might generate a vector containing 768 or 1536 dimensions.

The actual dimension depends on the model and configuration.

**Important:** Query embeddings and stored document embeddings must use compatible dimensions and the same embedding model/representation.

## 2.4 Semantic Similarity

Semantic similarity means comparing two pieces of text based on their meaning rather than matching their exact words.

Example:

```text
Query:
How can I reset my password?

Document:
Steps to recover your account credentials.
```

The sentences don't share many exact words, but their meanings are related.

Traditional keyword search might miss this relationship, whereas vector search can identify it.

## 2.5 Cosine Similarity

Cosine similarity measures the angle between two vectors.

It tells us how similar their directions are.

Formula:

Cosine Similarity(A, B) = (A . B) / (||A|| x ||B||)

Where:

- A = First vector.
- B = Second vector.
- A . B = Dot product.
- ||A|| = Magnitude of vector A.
- ||B|| = Magnitude of vector B.

Typical interpretation:

| Score | Interpretation |
|---|---|
| Close to 1 | Very similar direction |
| Close to 0 | Little directional similarity |
| Close to -1 | Opposite direction |

Example:

```javascript
const A = [1, 2];
const B = [2, 4];
```

Both vectors point in the same direction.

Cosine similarity = 1.

Another example:

```javascript
const A = [1, 2];
const B = [-1, -2];
```

They point in opposite directions.

Cosine similarity = -1.

For many text embedding models, cosine similarity is commonly used.

## 2.6 Dot Product

Dot product is another way to measure the relationship between two vectors.

Formula:

A . B = Sum(A[i] * B[i])

Example:

```javascript
const A = [1, 2, 3];
const B = [4, 5, 6];

// 1*4 + 2*5 + 3*6 = 32
```

Result: `32`

### Cosine Similarity vs Dot Product

| Cosine Similarity | Dot Product |
|---|---|
| Measures directional similarity | Measures alignment and magnitude |
| Normalizes vector magnitude | Magnitude affects result |
| Usually ranges from -1 to 1 | No fixed range |
| Useful when magnitude should not matter | Useful when magnitude is meaningful |

For normalized vectors, dot product and cosine similarity produce the same ranking.

## 2.7 Choosing an Embedding Model

Consider these factors:

- Quality: How well does it understand semantic meaning?
- Dimensions: How many values does it produce?
- Cost: Is it free or paid?
- Latency: How quickly does it generate embeddings?
- Language support: Which languages does it support?
- Maximum input: How much text can it process per request?

Popular embedding models:

- OpenAI embedding models.
- Google Gemini embedding models.
- Cohere Embed.
- BGE embedding models.
- Sentence Transformers.

---

# 3. Chunking

## 3.1 What Is Chunking?

Chunking is the process of dividing a large document into smaller pieces of text called chunks.

Example:

Original document:

```text
React is a JavaScript library for building user interfaces.

Components are reusable building blocks in React.

Props allow components to receive data from parent components.

State allows components to manage changing data.
```

After chunking:

```text
Chunk 1:
React is a JavaScript library for building user interfaces.

Chunk 2:
Components are reusable building blocks in React.

Chunk 3:
Props allow components to receive data from parent components.

Chunk 4:
State allows components to manage changing data.
```

Each chunk gets its own embedding.

## 3.2 Why Is Chunking Important?

- Large documents are difficult to retrieve accurately as a whole.
- Smaller chunks improve retrieval precision.
- Smaller context reduces unnecessary token usage.
- Relevant information can be provided without sending the entire document to the LLM.

Chunks that are too small can lose context, while chunks that are too large can contain unrelated information.

The goal is to find a suitable chunk size for your documents.

## 3.3 Types of Chunking

### A. Fixed-Size Chunking

Divides text into chunks based on a fixed number of characters or tokens.

Example:

```text
Chunk size: 100 tokens

Chunk 1: First 100 tokens
Chunk 2: Next 100 tokens
Chunk 3: Next 100 tokens
```

Advantages:
- Simple to implement.
- Predictable chunk sizes.
- Easy to process large documents.

Disadvantages:
- May break sentences or paragraphs.
- Can separate related information.

### B. Overlapping Chunking

In this approach, consecutive chunks share some content.

Example:

```text
Chunk 1: A B C D E
Chunk 2:       D E F G H
Chunk 3:             G H I J K
```

Here, two elements overlap between consecutive chunks.

Why is it useful?

Suppose a sentence starts at the end of one chunk and finishes in the next chunk. Overlap helps preserve surrounding context.

Important parameters:

- Chunk size: Total size of each chunk.
- Chunk overlap: Content shared between consecutive chunks.

Example:

```javascript
const chunkSize = 500;
const overlap = 100;
```

For character-based chunking, the next chunk starts 400 characters after the previous chunk's starting position.

### C. Recursive Chunking

Recursive chunking attempts to split text using increasingly smaller separators.

Typical separator order:

```javascript
[
  "\n\n", // Paragraph
  "\n",   // Line
  " ",    // Word
  ""      // Character
]
```

It first tries to split by paragraphs.

If a paragraph is too large, it tries lines, then words and finally characters.

Advantages:
- Preserves natural text boundaries.
- Reduces unnecessary sentence splitting.
- Useful for general documents.

### D. Heading-Based Chunking

Divides documents according to headings and subheadings.

Example:

```text
# React

## Components
Components are reusable UI building blocks.

## Props
Props allow data to be passed between components.

## State
State manages changing component data.
```

Each section can become a chunk or a group of chunks.

The heading can also be stored in chunk metadata or included in the chunk text.

Useful for:
- Documentation.
- Technical manuals.
- Company handbooks.
- Structured PDFs.

### E. Semantic Chunking

Semantic chunking divides text based on changes in meaning rather than a fixed number of characters or tokens.

Example:

```text
Paragraph 1:
React components and their lifecycle.

Paragraph 2:
React state management and hooks.

Paragraph 3:
PostgreSQL indexing and database optimization.
```

The first two paragraphs are related, while the third discusses a different topic.

Semantic chunking attempts to identify these changes in meaning and create boundaries accordingly.

Advantages:
- Better preservation of semantic context.
- Can improve retrieval for complex documents.

Disadvantages:
- More computationally expensive.
- More complex to implement.

## 3.4 Chunk Metadata

Metadata means additional information associated with a chunk.

Example:

```javascript
const chunk = {
  content: "React components are reusable UI building blocks.",

  metadata: {
    documentId: "doc_101",
    documentName: "React_Guide.pdf",
    pageNumber: 5,
    section: "Components",
    chunkIndex: 2
  }
};
```

Why is metadata important?

- Identify the original document.
- Show page numbers in citations.
- Filter search results.
- Delete or update chunks belonging to a document.
- Track the location of information.

**Important:** Metadata is not the embedding itself. It is additional information stored alongside the chunk.

---

# 4. Vector Database - PostgreSQL + pgvector

## 4.1 What Is a Vector Database?

A vector database stores and searches numerical vectors efficiently.

Traditional databases are excellent at exact matches, filtering and structured queries.

Vector databases allow us to search based on similarity between vectors.

Example:

```text
User query:
How can I recover my account?

Database results:
1. Steps to reset your password.
2. How to recover forgotten login credentials.
3. Account security and verification.
```

Even when the exact words are different, these chunks may be semantically related.

## 4.2 What Is pgvector?

pgvector is a PostgreSQL extension that allows PostgreSQL to store, index and search vector embeddings.

Instead of introducing a completely separate vector database, we can use PostgreSQL for both structured application data and vector search.

Advantages:

- Uses existing PostgreSQL infrastructure.
- Stores relational data and vectors together.
- Supports similarity search.
- Supports approximate nearest-neighbor indexes.
- Works with Node.js and Prisma.

## 4.3 Installing pgvector

Enable the extension:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

This enables vector data types and vector operations.

## 4.4 Creating a Table with Vector Columns

Suppose your embedding model generates 768-dimensional vectors.

```sql
CREATE TABLE document_chunks (
    id BIGSERIAL PRIMARY KEY,

    content TEXT NOT NULL,

    embedding VECTOR(768),

    document_name TEXT,

    page_number INTEGER,

    created_at TIMESTAMP DEFAULT NOW()
);
```

Explanation:

| Column | Purpose |
|---|---|
| id | Unique chunk ID |
| content | Actual text chunk |
| embedding | Numerical vector |
| document_name | Original document |
| page_number | Original page number |
| created_at | Creation timestamp |

`VECTOR(768)` means each stored vector must have 768 dimensions.

## 4.5 Inserting Embeddings

```sql
INSERT INTO document_chunks (
    content,
    embedding,
    document_name,
    page_number
)
VALUES (
    'React is a JavaScript library.',
    '[0.12, 0.45, 0.67, ...]',
    'react-guide.pdf',
    1
);
```

The vector is abbreviated for illustration. The actual vector must contain the required number of dimensions.

## 4.6 Similarity Search in pgvector

Suppose the user asks:

```text
What is React?
```

Your application generates an embedding for the question.

Then search for similar vectors:

```sql
SELECT
    content,
    document_name,
    page_number
FROM document_chunks
ORDER BY embedding <=> '[query_embedding]'
LIMIT 5;
```

Here:

- `<=>` calculates cosine distance.
- `ORDER BY` sorts by nearest vectors.
- `LIMIT 5` retrieves five nearest results.

### Important pgvector Operators

| Operator | Meaning |
|---|---|
| `<->` | L2 (Euclidean) distance |
| `<#>` | Negative inner product |
| `<=>` | Cosine distance |

**Important:** Distance and similarity are not the same thing.

Cosine Distance = 1 - Cosine Similarity

Smaller cosine distance means greater similarity.

## 4.7 HNSW vs IVFFlat

When a vector database contains many embeddings, comparing every vector can become expensive.

Indexes help speed up vector searches.

pgvector provides two popular approximate nearest-neighbor indexing methods.

### A. HNSW

HNSW stands for Hierarchical Navigable Small World.

It creates a graph structure that allows efficient navigation between similar vectors.

Advantages:
- Usually provides excellent search performance.
- Good recall.
- Doesn't require a separate training step.

Disadvantages:
- Uses more memory.
- Index construction can take longer.

### B. IVFFlat

IVFFlat stands for Inverted File with Flat storage.

It divides vectors into clusters and searches selected clusters instead of the entire dataset.

Advantages:
- Can use less memory.
- Index creation can be faster.
- Useful for large vector collections.

Disadvantages:
- Requires tuning.
- Needs sufficient data for good index performance.
- Search quality depends on how many lists are searched.

| HNSW | IVFFlat |
|---|---|
| Graph-based | Cluster-based |
| Usually higher recall | Recall depends on tuning |
| More memory usage | Often less memory |
| No training step | Requires data to build clusters |

## 4.8 Other Vector Databases

| Database | Description |
|---|---|
| Pinecone | Managed vector database |
| Qdrant | Vector search database |
| Chroma | Open-source vector database |
| Weaviate | Vector database with semantic search capabilities |
| pgvector | PostgreSQL extension for vector storage and search |

For this module, focus on PostgreSQL + pgvector.

---

# 5. Ingestion Pipeline

## 5.1 What Is an Ingestion Pipeline?

An ingestion pipeline is the process of taking raw documents, processing them and storing their searchable representations in a database.

In simple words:

**Document → Extract → Clean → Chunk → Embed → Store**

## 5.2 Document Parsing

Parsing means extracting readable information from uploaded files.

For example:

```text
company-policy.pdf
```

Your application extracts its text.

Popular JavaScript libraries:

- `pdfjs-dist` - PDF text extraction.
- `mammoth` - DOCX extraction.
- HTML parsers - HTML content extraction.

Example:

```javascript
const extractedText = `
Our company provides 20 days
of paid annual leave.

Employees must request leave
through the HR portal.
`;
```

## 5.3 Text Cleaning

Extracted documents may contain:

- Unnecessary whitespace.
- Repeated headers and footers.
- Special characters.
- Broken formatting.
- Unwanted page numbers.

Example:

```javascript
function cleanText(text) {
  return text
    .replace(/\s+/g, " ")
    .trim();
}
```

Don't blindly remove all line breaks because they may carry useful structural information.

## 5.4 Chunking

After cleaning, divide the document into smaller pieces.

```text
Cleaned Text
     |
     v
  Chunk 1
  Chunk 2
  Chunk 3
  Chunk 4
```

Each chunk should preserve enough context to make sense independently.

## 5.5 Generate Embeddings

Pass each chunk to an embedding model.

```javascript
const response = await ai.models.embedContent({
  model: "gemini-embedding-001",
  contents: chunk,
});

const embedding = response.embeddings[0].values;
```

Now each chunk has its own vector representation.

## 5.6 Store in the Database

Store the following information:

```javascript
{
  content: "Employees receive 20 days of annual leave.",

  embedding: [0.12, 0.45, 0.67],

  metadata: {
    documentId: "doc_101",
    documentName: "company-policy.pdf",
    pageNumber: 4,
    chunkIndex: 2
  }
}
```

The vector and its corresponding text must stay associated with each other.

## 5.7 Upsert

Upsert means:

- If a record doesn't exist, insert it.
- If a matching record already exists, update it.

Example:

```text
Document uploaded for first time
          |
          v
        INSERT

Document processed again
          |
          v
        UPDATE
```

The matching condition depends on your application, such as a document ID and chunk ID.

## 5.8 Deduplication

Deduplication means identifying and preventing duplicate documents or chunks.

Suppose a user uploads the same PDF twice.

Without deduplication:

```text
Document A -> 10 chunks
Document A -> 10 more chunks
```

Your database now contains duplicate content.

You can use:

- File hashes.
- Document IDs.
- Chunk hashes.
- Unique constraints.

Example:

```javascript
import crypto from "node:crypto";

function generateHash(content) {
  return crypto
    .createHash("sha256")
    .update(content)
    .digest("hex");
}
```

## 5.9 Re-indexing Changed Files

Suppose a company policy document changes.

The previous embeddings may no longer represent the updated document.

You need to:

1. Detect that the document has changed.
2. Identify its existing chunks.
3. Remove or replace outdated chunks.
4. Extract the new content.
5. Generate new chunks.
6. Generate new embeddings.
7. Store the updated records.

A useful approach is to calculate a document hash and compare it with the previously stored hash.

**Important:** Don't leave old and new versions mixed together. Use transactions or versioning so retrieval doesn't return stale chunks.

---

# 6. Retrieval

## 6.1 What Is Retrieval?

Retrieval is the process of finding relevant information from stored documents based on a user's query.

Example:

```text
User:
How many annual leaves do employees receive?
```

Your application:

1. Generates an embedding for the query.
2. Searches the vector database.
3. Retrieves the most relevant chunks.
4. Passes those chunks to the LLM.

## 6.2 Top-K Retrieval

Top-K retrieval means retrieving the K most relevant results from a search.

Example:

```javascript
const topK = 5;
```

This means your application retrieves five nearest chunks.

SQL example:

```sql
SELECT content, document_name, page_number
FROM document_chunks
ORDER BY embedding <=> '[query_embedding]'
LIMIT 5;
```

Why is Top-K important?

- Too few chunks might miss useful information.
- Too many chunks might introduce irrelevant information.
- More context means more tokens and potentially higher cost.

Experiment with different K values.

## 6.3 Metadata Filtering

Metadata filtering means restricting search results using additional conditions.

Example:

Suppose your database contains documents from multiple companies.

You want to retrieve information only from company A.

```sql
SELECT content
FROM document_chunks
WHERE company_id = 'company_A'
ORDER BY embedding <=> '[query_embedding]'
LIMIT 5;
```

Other possible filters:

- Document ID.
- Department.
- Document category.
- Page number.
- Creation date.
- User ID.

**Security note:** Access-control filters must be enforced by your backend/database, not trusted to the LLM.

## 6.4 MMR (Maximal Marginal Relevance)

MMR is a retrieval technique that balances:

1. Relevance to the user's query.
2. Diversity among retrieved results.

Why do we need it?

Suppose the user asks:

```text
Explain React hooks.
```

Your vector database returns:

```text
Chunk 1: useState hook
Chunk 2: useState hook
Chunk 3: useState hook
Chunk 4: useEffect hook
Chunk 5: useContext hook
```

The first three chunks are very similar.

This creates redundant context.

MMR tries to select relevant but diverse chunks.

Conceptual formula:

MMR = lambda * Sim(D,Q) - (1-lambda) * max Sim(D,D_selected)

Where:

- D = Candidate document/chunk.
- Q = User query.
- D_selected = Already selected chunks.
- lambda = Balance between relevance and diversity.

If lambda is closer to 1, MMR emphasizes relevance.

If lambda is closer to 0, it emphasizes diversity.

**Remember:** Top-K prioritizes similarity, whereas MMR also considers redundancy.

## 6.5 Hybrid Search

Hybrid search combines two types of search:

1. Keyword search.
2. Vector search.

### A. Keyword Search

Keyword search looks for exact or related terms in the text.

Example:

```text
Query: PostgreSQL indexing
```

A keyword search looks for documents containing terms such as:

```text
PostgreSQL
indexing
```

BM25 is a popular ranking algorithm used for keyword-based information retrieval.

PostgreSQL full-text search can also be used to implement keyword search.

### B. Vector Search

Vector search finds semantically similar content using embeddings.

Example:

```text
Query:
How do I make database queries faster?

Document:
PostgreSQL indexing improves query performance.
```

The exact words differ, but their meanings are related.

### Why Combine Both?

Keyword search is good at:

- Exact matches.
- Technical terms.
- Identifiers.
- Product codes.

Vector search is good at:

- Semantic meaning.
- Paraphrases.
- Related concepts.
- Natural-language questions.

Hybrid search combines their strengths.

```text
              User Query
                  |
          -----------------
          |               |
     Keyword Search   Vector Search
        (BM25)          (Embeddings)
          |               |
          v               v
      Results A       Results B
          |               |
          -----------------
                  |
                  v
             Result Fusion
                  |
                  v
          Final Ranked Results
```

## 6.6 RRF (Reciprocal Rank Fusion)

RRF is a technique used to combine rankings from multiple search systems.

Example:

Keyword search returns:

| Chunk | Rank |
|---|---|
| A | 1 |
| B | 2 |
| C | 3 |

Vector search returns:

| Chunk | Rank |
|---|---|
| B | 1 |
| C | 2 |
| D | 3 |

Both systems agree that B and C are useful.

RRF combines their rankings.

Formula:

RRF(d) = Sum(1 / (k + rank(d)))

Where:

- d = Document/chunk.
- k = Constant, commonly 60.
- rank(d) = Position of the document in a result list.

The system calculates a combined score and ranks results again.

**Remember:** RRF combines rankings, not raw embedding vectors or BM25 scores.

---

# 7. Reranking

## 7.1 What Is Reranking?

Reranking is the process of taking initially retrieved results and evaluating them again to improve their order based on relevance to the query.

Why do we need it?

Vector search is fast and useful, but the closest vector isn't necessarily the best answer.

Example:

User query:

```text
What is the refund policy for online purchases?
```

Initial retrieval:

| Chunk | Initial Rank |
|---|---|
| Online purchase procedure | 1 |
| General refund policy | 2 |
| Refund policy for online orders | 3 |
| Payment methods | 4 |

A reranker may determine that the third chunk is actually the most relevant.

After reranking:

| Chunk | New Rank |
|---|---|
| Refund policy for online orders | 1 |
| General refund policy | 2 |
| Online purchase procedure | 3 |
| Payment methods | 4 |

## 7.2 How Reranking Works

1. Retrieve candidate chunks using vector or hybrid search.
2. Pass the query and candidate chunks to a reranking model.
3. The model evaluates their relevance.
4. It assigns relevance scores.
5. Sort chunks by their scores.
6. Pass the best chunks to the LLM.

## 7.3 Cross-Encoder

A cross-encoder is a model that evaluates a query and a document together.

Example:

```text
Query:
What is the refund policy?

Document:
Customers can request a refund within 30 days.
```

The model processes both together and predicts a relevance score.

Unlike a bi-encoder embedding approach, which independently represents the query and document before comparing vectors, a cross-encoder can directly examine their relationship.

| Bi-Encoder | Cross-Encoder |
|---|---|
| Encodes query and document separately | Processes query-document pairs together |
| Suitable for large-scale retrieval | Suitable for reranking candidates |
| Faster similarity search | More computationally expensive |
| Used for initial retrieval | Often used after initial retrieval |

## 7.4 Cohere Rerank

Cohere provides reranking models that evaluate how relevant documents are to a given query.

Example:

```text
User Query
    |
    v
Vector / Hybrid Search
    |
    v
Top 20 Chunks
    |
    v
Cohere Rerank
    |
    v
Best 5 Chunks
    |
    v
LLM
```

The idea is to retrieve a broad set of candidates first, then use a more expensive relevance model to select the strongest ones.

**Important:** Reranking improves ordering. It does not create new knowledge or guarantee that retrieved information is correct.

---

# 8. Answer Generation with Citations

## 8.1 What Is Answer Generation?

After retrieving relevant chunks, we provide them to an LLM as context.

The LLM uses:

- User's question.
- Retrieved document chunks.
- System instructions.

It generates an answer based on the retrieved information.

Example:

User:

```text
How many annual leaves do employees receive?
```

Retrieved context:

```text
Document: company-policy.pdf
Page: 4

Employees are entitled to 20 days
of paid annual leave.
```

Prompt sent to the LLM:

```text
You are an assistant that answers
questions using the provided context.

Rules:
1. Use only the provided context.
2. Do not invent information.
3. If the answer is unavailable,
   say you don't know.

Context:
Employees are entitled to 20 days
of paid annual leave.

Question:
How many annual leaves do employees receive?
```

Expected answer:

```text
Employees receive 20 days of paid
annual leave.

Source: company-policy.pdf
Page: 4
```

## 8.2 What Are Citations?

Citations tell users where the information in an answer came from.

In RAG, citations can include:

- Document name.
- Page number.
- Section title.
- Source URL.
- Relevant text excerpt.

Example:

```json
{
  "answer": "Employees receive 20 days of annual leave.",
  "sources": [
    {
      "document": "company-policy.pdf",
      "page": 4,
      "chunkId": "chunk_102"
    }
  ]
}
```

Why are citations important?

- Users can verify the answer.
- They increase transparency.
- They help identify incorrect responses.
- They make document-based AI applications more trustworthy.

**Important:** Preserve source metadata throughout ingestion and retrieval. If you lose page numbers or document IDs during chunking, producing accurate citations becomes difficult.

## 8.3 Handling Insufficient Context

One of the biggest problems in AI applications is hallucination.

Suppose the document contains:

```text
Employees receive 20 days of annual leave.
```

User asks:

```text
How many sick leaves do employees receive?
```

The retrieved information does not answer the question.

Your system should not allow the LLM to invent a number.

Use a system prompt such as:

```text
Answer only using the provided context.

If the context does not contain
sufficient information to answer
the question, respond:

"I don't know based on the
available documents."
```

However, prompting alone is not enough.

Also consider:

- Similarity thresholds.
- Retrieval quality.
- Reranking.
- Context validation.
- Evaluation with test questions.

A high similarity score does not automatically mean the retrieved chunk contains the answer.

---

# 9. Complete RAG Architecture

Now connect everything you learned.

## A. Document Ingestion

```text
         Upload PDF
             |
             v
       Document Parser
             |
             v
        Text Cleaning
             |
             v
          Chunking
             |
             v
       Embedding Model
             |
             v
      PostgreSQL + pgvector
```

## B. User Query and Retrieval

```text
         User Question
               |
               v
        Query Embedding
               |
               v
        Vector Search
               |
               v
         Hybrid Search
               |
               v
           Reranking
               |
               v
        Relevant Chunks
               |
               v
               LLM
               |
               v
        Answer + Citations
```

## C. Example: Ask My Docs

Suppose you upload a 50-page college handbook.

The application processes all pages and stores their chunks and embeddings.

A user asks:

```text
What is the minimum attendance required?
```

The system:

1. Converts the question into an embedding.
2. Searches pgvector.
3. Retrieves relevant attendance-policy chunks.
4. Optionally reranks the results.
5. Sends the best chunks to the LLM.
6. Generates an answer.
7. Displays the handbook name and page number.

Result:

```text
The minimum attendance requirement
is 75%.

Source: College_Handbook.pdf
Page: 18
```

If the handbook doesn't contain this information, the application should say it couldn't find the answer.

---

# 10. Important Concepts - Quick Revision

| Concept | What It Does |
|---|---|
| Embeddings | Converts text into numerical vectors |
| Cosine Similarity | Measures similarity between vector directions |
| Dot Product | Measures vector alignment and magnitude |
| Chunking | Splits documents into smaller pieces |
| Metadata | Stores additional information about chunks |
| pgvector | Enables vector storage and search in PostgreSQL |
| HNSW | Graph-based approximate vector index |
| IVFFlat | Cluster-based approximate vector index |
| Ingestion | Processes documents and stores embeddings |
| Upsert | Inserts or updates records |
| Top-K | Retrieves K nearest results |
| MMR | Balances relevance and diversity |
| Hybrid Search | Combines keyword and vector search |
| RRF | Combines multiple result rankings |
| Reranking | Reorders retrieved results based on relevance |
| Cross-Encoder | Evaluates query-document relevance together |
| Citations | Identifies the original information source |

---

# 11. Practical Project: Ask My Docs

## Project Goal

Build an AI chatbot that can answer questions using your own uploaded documents.

### Tech Stack

- Next.js
- Node.js
- PostgreSQL
- pgvector
- Prisma
- Embedding API
- LLM API

### Required Features

1. Upload PDF and other supported documents.
2. Extract and clean document text.
3. Split text into chunks.
4. Generate embeddings.
5. Store chunks and embeddings in pgvector.
6. Retrieve relevant chunks when a user asks a question.
7. Generate answers using retrieved context.
8. Display document name and page citations.
9. Say "I don't know" when the answer isn't available.
10. Support document updates and deduplication.

### Completion Criteria

Test the application with 20 questions and verify that it produces correct answers with correct citations.

---

# 12. Module 5 Learning Checklist

- [ ] Understand embeddings and generate vectors using an embedding API.
- [ ] Calculate cosine similarity and understand dot product.
- [ ] Implement fixed-size and recursive chunking with overlap.
- [ ] Store chunks and metadata in PostgreSQL.
- [ ] Enable pgvector and create vector columns.
- [ ] Implement similarity search using SQL.
- [ ] Build a complete document ingestion pipeline.
- [ ] Implement deduplication and document re-indexing.
- [ ] Implement Top-K retrieval and metadata filters.
- [ ] Understand and implement MMR.
- [ ] Implement hybrid search using BM25 and vector search.
- [ ] Implement RRF to combine rankings.
- [ ] Integrate a reranking model.
- [ ] Generate answers using retrieved context.
- [ ] Display accurate document and page citations.
- [ ] Handle questions when relevant context is unavailable.
- [ ] Test the application with 20 questions.

---

# 13. Final Learning Order

Follow this order while studying:

1. Embeddings and similarity.
2. Chunking strategies.
3. PostgreSQL and pgvector.
4. Ingestion pipeline.
5. Vector retrieval and hybrid search.
6. Reranking.
7. Answer generation with citations.
8. Build Ask My Docs.

**Important:** First understand how RAG works internally. Implement the concepts using JavaScript/TypeScript and Node.js before depending on LangChain or other abstraction frameworks.

The goal is not just to use a RAG framework, but to understand and build the complete RAG pipeline yourself.
