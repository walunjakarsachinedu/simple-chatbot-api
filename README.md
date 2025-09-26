## request payload
```ts
{
  task_id: string,                  // aka view id
  item_indexes: number[],           // optional array of item indexes
  messages: {
    role: "user" | "assistant",     // mostly "user"
    content: string                 // user message
  }[]
}
```

## response payload
```ts
{
  conversation_id?: string,          // generated if not provided in query
  conversation_label?: string,       // generated if not provided in query
  message: {
    content_type: "text" | "file",
    content: string                  // response to be shown to user
  },
  total_duration: number             // in milliseconds
}
```

---

## usage curl
```bash
curl -X POST "http://localhost:3000/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "task_id": "view_123",
    "item_indexes": [0, 2, 5],
    "messages": [
      {
        "role": "user",
        "content": "Hello, can you summarize the items?"
      }
    ]
  }'
```
