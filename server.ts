import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Server-side Gemini endpoint to parse Nepali/English kirana voice transcripts into structured Khata entries
  app.post('/api/ai/parse-transaction', async (req, res) => {
    try {
      const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
      const language = req.body?.language === 'en' ? 'en' : 'ne';

      if (!transcript) {
        return res.status(400).json({ error: 'Please provide a transcript or message to parse.' });
      }

      const ai = getAiClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Parse this kirana shopkeeper statement (in Nepali, Romanized Nepali, or English) into a structured accounting transaction.\nPreferred UI language: ${language === 'ne' ? 'Nepali' : 'English'}\nStatement: "${transcript}"`,
        config: {
          systemInstruction: [
            'You are HisabSathi AI, an accurate Nepali Kirana Pasal (grocery store) accounting assistant.',
            'Extract transaction details from shopkeeper voice or text inputs in Nepali (Devanagari), Romanized Nepali, or English.',
            'Transaction types:',
            '- "credit_sale": Customer took goods on credit / udharo (e.g., "रामले १५०० को सामान उधारो लग्यो", "Ram took goods worth 1500 on credit").',
            '- "cash_sale": Customer bought goods and paid cash immediately (e.g., "२०० को तेल नगद बेचें", "Sold oil for 200 cash").',
            '- "repayment": Customer paid back previous udharo / credit (e.g., "मायाले १००० रुपैयाँ तिरी", "Maya paid back 1000").',
            '- "expense": Shop daily expense like tea, electricity, delivery, rent (e.g., "चिया र डेलिभरीमा ३०० खर्च भयो").',
            '- "purchase": Buying wholesale stock from a supplier (e.g., "होलसेलबाट ५००० को चामल किनें").',
            'Convert Nepali numerals (०१२३४५६७८९) to standard numbers.',
            'If customerName is not specified (e.g., cash sale or shop expense), use "Walk-in Customer" for cash_sale, "Shop Expense" for expense, or "Wholesale Supplier" for purchase.',
            'For credit_sale, receivedAmount is 0 unless partial cash was also paid.',
            'For cash_sale or repayment, receivedAmount equals amount.',
            'Provide a concise, friendly 1-sentence assistantReply reminding the user to review and confirm before saving.',
          ].join('\n'),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              customerName: {
                type: Type.STRING,
                description: 'Customer, supplier, or expense payee name.',
              },
              transactionType: {
                type: Type.STRING,
                description: 'One of: credit_sale, cash_sale, repayment, expense, purchase',
              },
              amount: {
                type: Type.NUMBER,
                description: 'Total transaction amount in NPR.',
              },
              receivedAmount: {
                type: Type.NUMBER,
                description: 'Cash amount received right now in NPR (0 for pure credit sale).',
              },
              itemsSummary: {
                type: Type.STRING,
                description: 'Short description of items or reason (max 80 chars).',
              },
              productName: {
                type: Type.STRING,
                description: 'Optional primary product name if a specific product sale was mentioned, otherwise empty string.',
              },
              quantitySold: {
                type: Type.NUMBER,
                description: 'Optional numeric quantity sold if mentioned, otherwise 0.',
              },
              unitLabel: {
                type: Type.STRING,
                description: 'Optional unit label like "pcs", "bottles", "sacks", or empty string.',
              },
              assistantReply: {
                type: Type.STRING,
                description: 'Brief confirmation prompt in the requested language.',
              },
            },
            required: [
              'customerName',
              'transactionType',
              'amount',
              'receivedAmount',
              'itemsSummary',
              'productName',
              'quantitySold',
              'unitLabel',
              'assistantReply',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'AI returned an empty response.' });
      }

      const parsed = JSON.parse(rawText);
      const validTypes = ['credit_sale', 'cash_sale', 'repayment', 'expense', 'purchase'];
      if (!validTypes.includes(parsed.transactionType)) {
        parsed.transactionType = 'credit_sale';
      }
      parsed.amount = Math.max(0, Number(parsed.amount) || 0);
      parsed.receivedAmount = Math.max(0, Number(parsed.receivedAmount) || 0);

      return res.json(parsed);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to parse transaction with Gemini AI.';
      console.error('Error in /api/ai/parse-transaction:', message);
      return res.status(500).json({ error: message });
    }
  });

  // Business insight generation endpoint
  app.post('/api/ai/business-insight', async (req, res) => {
    try {
      const summary = req.body?.summary;
      const language = req.body?.language === 'ne' ? 'ne' : 'en';
      if (!summary) {
        return res.status(400).json({ error: 'Missing business summary data.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a concise 2-sentence practical kirana shop insight in ${language === 'ne' ? 'Nepali (Devanagari)' : 'English'} based strictly on these numbers: ${JSON.stringify(summary)}. Use "रु." for Nepali Rupee currency. Keep it warm, encouraging, and factual without inventing inventory counts.`,
      });

      const insight = (response.text ?? '').trim();
      return res.json({ insight });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to generate insight.';
      console.error('Error in /api/ai/business-insight:', message);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HisabSathi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
