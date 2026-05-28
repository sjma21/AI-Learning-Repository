CREATE TABLE conversations (
    id UUID PRIMARY KEY,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE messages (
    id UUID PRIMARY KEY,
    conversation_id UUID REFERENCES conversations(id),
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_conversation_id
ON messages(conversation_id);

CREATE INDEX idx_created_at
ON messages(created_at);


CREATE TABLE episodic_memories (
    id UUID PRIMARY KEY,
    conversation_id UUID REFERENCES conversations(id),

    content TEXT NOT NULL,

    embedding VECTOR(1536),

    created_at TIMESTAMP DEFAULT NOW()
);


CREATE TABLE semantic_memories (
    id UUID PRIMARY KEY,

    conversation_id UUID REFERENCES conversations(id),

    memory_key VARCHAR(255) NOT NULL,

    memory_value TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT NOW(),

    updated_at TIMESTAMP DEFAULT NOW(),

    UNIQUE(conversation_id, memory_key)
);


CREATE TABLE conversation_summaries (
    id UUID PRIMARY KEY,

    conversation_id UUID REFERENCES conversations(id),

    summary TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT NOW()
);




