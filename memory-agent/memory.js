import { pool } from "./db.js";
import { v4 as uuidv4 } from "uuid";
import pgvector from "pgvector";
import { extractSemanticMemory } from "./llm.js";
import {
    summarizeConversation
  } from "./llm.js";

import { createEmbedding } from "./llm.js";

export async function createConversation() {
  const conversationId = uuidv4();

  await pool.query(
    `
    INSERT INTO conversations (id)
    VALUES ($1)
    `,
    [conversationId]
  );

  return conversationId;
}

export async function addMessage(
  conversationId,
  role,
  content
) {
  await pool.query(
    `
    INSERT INTO messages (
      id,
      conversation_id,
      role,
      content
    )
    VALUES ($1, $2, $3, $4)
    `,
    [uuidv4(), conversationId, role, content]
  );
}

export async function getRecentMessages(
  conversationId,
  limit = 10
) {
  const result = await pool.query(
    `
    SELECT role, content
    FROM messages
    WHERE conversation_id = $1
    ORDER BY created_at DESC
    LIMIT $2
    `,
    [conversationId, limit]
  );

  return result.rows.reverse();
}

export async function storeEpisodicMemory(
  conversationId,
  content
) {
  const embedding =
    await createEmbedding(content);

  await pool.query(
    `
    INSERT INTO episodic_memories (
      id,
      conversation_id,
      content,
      embedding
    )
    VALUES ($1, $2, $3, $4)
    `,
    [
      uuidv4(),
      conversationId,
      content,
      pgvector.toSql(embedding),
    ]
  );
}

export async function retrieveRelevantMemories(
  query,
  limit = 5
) {
  const embedding =
    await createEmbedding(query);

  const result = await pool.query(
    `
    SELECT content,
           embedding <=> $1 AS distance
    FROM episodic_memories
    ORDER BY distance
    LIMIT $2
    `,
    [
      pgvector.toSql(embedding),
      limit,
    ]
  );

  return result.rows;
}


export function shouldStoreMemory(text) {
    if (text.length < 20) {
      return false;
    }
  
    const ignored = [
      "okay",
      "thanks",
      "lol",
      "nice",
    ];
  
    return !ignored.includes(
      text.toLowerCase().trim()
    );
  }


  export async function storeSemanticMemory(
    conversationId,
    key,
    value
  ) {
    await pool.query(
      `
      INSERT INTO semantic_memories (
        id,
        conversation_id,
        memory_key,
        memory_value
      )
      VALUES ($1, $2, $3, $4)
  
      ON CONFLICT (
        conversation_id,
        memory_key
      )
  
      DO UPDATE SET
        memory_value = EXCLUDED.memory_value,
        updated_at = NOW()
      `,
      [
        uuidv4(),
        conversationId,
        key,
        value,
      ]
    );
  }

  export async function getSemanticMemories(
    conversationId
  ) {
    const result = await pool.query(
      `
      SELECT memory_key, memory_value
      FROM semantic_memories
      WHERE conversation_id = $1
      `,
      [conversationId]
    );
  
    return result.rows;
  }

  export async function storeSummary(
    conversationId,
    summary
  ) {
    await pool.query(
      `
      INSERT INTO conversation_summaries (
        id,
        conversation_id,
        summary
      )
      VALUES ($1, $2, $3)
      `,
      [
        uuidv4(),
        conversationId,
        summary,
      ]
    );
  }
  export async function getLatestSummary(
    conversationId
  ) {
    const result = await pool.query(
      `
      SELECT summary
      FROM conversation_summaries
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [conversationId]
    );
  
    return result.rows[0]?.summary || "";
  }
  export async function maybeSummarizeConversation(
    conversationId
  ) {
    const result = await pool.query(
      `
      SELECT role, content
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
      `,
      [conversationId]
    );

    const messages = result.rows;

    // Temporary testing threshold
    if (messages.length < 5) {
      return;
    }

    const oldMessages =
      messages.slice(0, 3);

    console.log(
      "\n[Messages Being Summarized]"
    );

    console.log(oldMessages);

    const summary =
      await summarizeConversation(
        oldMessages
      );

    console.log(
      "\n[Generated Summary]"
    );

    console.log(summary);

    await storeSummary(
      conversationId,
      summary
    );

    console.log(
      "\n[Summary Stored]"
    );
  }