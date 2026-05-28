import express from "express";

import {
  generateChatResponse,
} from "../services/chat.service.js";

const router = express.Router();

router.post(
  "/chat",
  async (req, res) => {

    try {

      const { prompt } = req.body;

      if (!prompt) {
        return res.status(400).json({
          error: "Prompt required",
        });
      }

      const result =
        await generateChatResponse(
          prompt
        );

      return res.json(result);

    } catch (error) {

      console.error(error);

      return res.status(500).json({
        error: "Internal server error",
      });
    }
  }
);

export default router;