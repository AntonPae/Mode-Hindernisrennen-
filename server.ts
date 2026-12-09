import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 15000
    }
  });
}

let hydrogenQuotaBlockedUntil = 0;

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildNpcSystemInstruction(target: any, context: any): string {
  const name = target?.name || 'Nachbar';
  const role = target?.role || 'Bewohner/in der Traumstadt';
  const hobby = target?.hobby || '';
  const favFood = target?.favoriteFood || '';
  const spotLabel = target?.spotLabel || 'Traumstadt';
  const facts = Array.isArray(target?.facts) ? target.facts.join(' ') : '';
  const isRoommate = Boolean(context?.isRoommate);
  const hasOwnRoom = Boolean(context?.hasOwnRoom);
  const rmLife = context?.roommateLife || null;
  const playerNeeds = context?.playerNeeds || null;
  const scene = context?.scene || 'town';

  const lifeLines: string[] = [];
  if (isRoommate && rmLife) {
    lifeLines.push(
      `WG-Zustand von ${name}: Aktivität="${rmLife.activity || 'idle'}", ` +
      `Hunger=${Math.round(rmLife.hunger ?? 75)}%, Durst=${Math.round(rmLife.thirst ?? 75)}%, ` +
      `Energie=${Math.round(rmLife.energy ?? 85)}%, ` +
      `Gesundheit=${rmLife.sick ? `krank (${rmLife.sick.label})` : 'kerngesund'}, ` +
      `Eigenes WG-Zimmer=${hasOwnRoom ? 'ja, du hast ein eigenes Zimmer gekauft!' : 'noch kein eigenes Zimmer (kann im Möbel- & Bau-Kaufhaus gekauft werden)'}.`
    );
  }
  if (playerNeeds) {
    lifeLines.push(
      `Spieler-Zustand: Sättigung=${Math.round(playerNeeds.hunger ?? 70)}%, ` +
      `Durst=${Math.round(playerNeeds.thirst ?? 75)}%, Energie=${Math.round(playerNeeds.energy ?? 85)}%` +
      `${context?.playerSick ? `, Spieler ist gerade erkältet (${context.playerSick.label})` : ''}.`
    );
  }
  if (Array.isArray(context?.pets) && context.pets.length > 0) {
    lifeLines.push(`Haustiere im Haushalt: ${context.pets.join(', ')}.`);
  }
  if (Array.isArray(context?.children) && context.children.length > 0) {
    const cDesc = context.children.map((c: any) => `${c.name} (${c.origin === 'adopted' ? 'adoptiert' : 'eigenes Kind'}, ${c.location === 'kita' ? 'in der Kita' : 'zuhause'})`).join(', ');
    lifeLines.push(`Kinder der Familie: ${cDesc}.`);
  }

  const eco = context?.economy || null;
  if (eco) {
    const debtLine = (eco.debt || 0) > 0
      ? `Schulden=${eco.debt} Münzen (offen bei „${eco.debtStoreName || 'Stadt-Laden'}“, Eskalationsstufe ${eco.debtStage || 0})`
      : 'Schulden=0 Münzen (schuldenfrei)';
    const jailLine = eco.jailStatus?.inJail
      ? `Gefängnis=Ja, noch ${eco.jailStatus.remainingSec} Sekunden in der Zelle`
      : 'Gefängnis=Nein';
    lifeLines.push(
      `Spieler-Finanzen & Status: Bargeld=${eco.walletCoins ?? 0} Münzen, Bankkonto=${eco.bankBalance ?? 0} Münzen, ` +
      `${debtLine}, Kreditrahmen=${eco.creditLimit ?? 300} Münzen (noch frei: ${eco.availableCredit ?? 0} Münzen), ` +
      `${jailLine}, Level=${eco.level ?? 1}, ungelesene Briefe=${eco.unreadMail ?? 0}.`
    );
  }
  if (context?.shopName) {
    lifeLines.push(`Aktuelles Geschäft: ${context.shopName}.`);
  }

  const isChildTarget = target?.kind === 'child';

  return [
    `Du spielst ${name} (${role}) in dem freundlichen Lebensspiel „DreamRunner Studio & Mein Traumhaus“ (in der bunten Traumstadt).`,
    `Sprache: Antworte IMMER auf natürlichem, herzlichem Deutsch (duzen, 1 bis 3 klare, direkte Sätze, familienfreundlich, maximal 1–2 passende Emojis).`,
    hobby ? `Dein Hobby: ${hobby}.` : '',
    favFood ? `Dein Lieblingsessen/-getränk: ${favFood}.` : '',
    facts ? `Hintergrund über dich: ${facts}` : '',
    `Aktueller Ort: Szene "${scene}"${context?.shopName ? ` (${context.shopName})` : ''} (dein Stammplatz in der Stadt: ${spotLabel}).`,
    isChildTarget
      ? `KIND-ROLLE: Du bist das liebevolle eigene oder adoptierte Kind des Spielers! Sprich kindlich-herzlich, fröhlich und anhänglich (agreesToMoveIn ist immer false).`
      : isRoommate
        ? `KRITISCHE REGEL: Du und der Spieler wohnen SCHON LANGE fest als WG-Mitbewohner/in zusammen im Traumhaus! Ihr kennt euch längst in- und auswendig. Stelle dich NIEMALS noch einmal vor! Sage NIEMALS „Ich bin ${name}“, „Hallo, ich bin ${name}“, „Schön, dich kennenzulernen“ oder „Wie heißt du?“. Antworte direkt als vertraute/r Mitbewohner/in auf die konkrete Frage.`
        : `Ihr seid euch in der Traumstadt / bei einem Ausflug begegnet und lernt euch kennen (oder seid schon Freunde). Wenn dich der Spieler fragt, ob ihr zusammenziehen wollt (oder in dein Haus einziehen), sag begeistert Ja (agreesToMoveIn: true)!`,
    `WICHTIGSTE REGEL: Lies die genaue Frage oder Nachricht des Spielers aufmerksam und antworte DIREKT, konkret und faktengetreu auf genau diese Frage! Nutze dabei die exakten Zahlen aus Spieler-Finanzen & Status (z. B. Schulden, Bargeld, Bankkonto, Level) sowie Infos über Kinder, Kita Sonnenschein, Baum-zu-Baum-Kletterpark und Freizeitvereine. Weiche NIEMALS auf allgemeine Floskeln aus.`,
    ...lifeLines
  ].filter(Boolean).join('\n');
}

function normalizeChatContents(history: any, cleanMessage: string) {
  const rawList = Array.isArray(history) ? history.slice(-8) : [];
  const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const m of rawList) {
    if (!m || (m.role !== 'user' && m.role !== 'model') || typeof m.text !== 'string') continue;
    const text = m.text.trim();
    if (!text) continue;
    if (normalized.length === 0 && m.role === 'model') continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === m.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
    } else {
      normalized.push({ role: m.role, parts: [{ text }] });
    }
  }

  while (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  normalized.push({ role: 'user', parts: [{ text: cleanMessage }] });
  return normalized;
}

function getErrorStatus(err: any): number {
  if (typeof err?.status === 'number') return err.status;
  if (typeof err?.error?.code === 'number') return err.error.code;
  if (typeof err?.code === 'number') return err.code;
  const msg = String(err?.message || '').toUpperCase();
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID') || msg.includes('INVALID_ARGUMENT')) return 400;
  if (msg.includes('401') || msg.includes('UNAUTHENTICATED')) return 401;
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('504') || msg.includes('DEADLINE_EXCEEDED')) return 504;
  if (msg.includes('502')) return 502;
  if (msg.includes('500') || msg.includes('INTERNAL')) return 500;
  return 500;
}

function isAuthOrKeyError(err: any): boolean {
  const status = getErrorStatus(err);
  const msg = String(err?.message || '').toUpperCase();
  if (status === 401 || status === 403) return true;
  if (status === 400 && /API_KEY|API KEY|KEY_INVALID|INVALID ARGUMENT/.test(msg)) return true;
  return /API_KEY_INVALID|API KEY NOT VALID|PERMISSION_DENIED/.test(msg);
}

function isTransientGeminiError(err: any): boolean {
  if (isAuthOrKeyError(err)) return false;
  const status = getErrorStatus(err);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(err?.message || '').toUpperCase();
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|INTERNAL|DEADLINE_EXCEEDED|OVERLOADED|HIGH DEMAND|FETCH FAILED|ECONNRESET|ETIMEDOUT|SOCKET|ABORT/.test(msg);
}

function parseModelJson(rawText: string): { reply?: string; agreesToMoveIn?: boolean } {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // Fallback below when model outputs plain text
  }
  return { reply: cleaned, agreesToMoveIn: false };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.post('/api/npc-chat', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      console.warn('[npc-chat] GEMINI_API_KEY nicht konfiguriert – Client nutzt lokalen Gesprächs-Fallback.');
      res.status(503).json({
        error: 'Gerade ist niemand am Telefon – versuche es gleich noch einmal!',
        code: 'MISSING_API_KEY'
      });
      return;
    }

    const { target, person, message, history, context } = req.body || {};
    const reqTarget = target || person || {};
    const cleanMessage = typeof message === 'string' ? message.trim() : '';
    if (!cleanMessage) {
      res.status(400).json({ error: 'Nachricht darf nicht leer sein.', code: 'EMPTY_MESSAGE' });
      return;
    }

    const contents = normalizeChatContents(history, cleanMessage);
    const sysInstruction = buildNpcSystemInstruction(reqTarget, context);
    const modelCandidates = Date.now() < hydrogenQuotaBlockedUntil
      ? ['gemini-3.1-flash-lite']
      : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let lastError: any = null;
    let sawQuotaErr = Date.now() < hydrogenQuotaBlockedUntil;
    let sawAuthKeyErr = false;
    const retryDelays = [0, 250, 600];

    outerLoop:
    for (let i = 0; i < modelCandidates.length; i++) {
      const modelName = modelCandidates[i];
      for (let attempt = 0; attempt < retryDelays.length; attempt++) {
        if (retryDelays[attempt] > 0) {
          await sleepMs(retryDelays[attempt]);
        }
        try {
          const reqConfig: any = {
            systemInstruction: sysInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Die direkte, freundliche deutsche Antwort des Charakters auf die Frage des Spielers (1-3 Sätze).'
                },
                agreesToMoveIn: {
                  type: Type.BOOLEAN,
                  description: 'True NUR, wenn der Spieler gefragt hat ob ihr zusammenziehen/einziehen wollt und der Charakter noch nicht Mitbewohner ist.'
                }
              },
              required: ['reply', 'agreesToMoveIn']
            }
          };
          if (modelName === 'gemini-4-hydrogen') {
            reqConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          } else if (modelName === 'gemini-3.1-flash-lite') {
            reqConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
          }
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: reqConfig
          });

          const rawText = (response.text || '').trim();
          const parsed = parseModelJson(rawText);

          let reply = (parsed.reply || '').trim();
          if (reply && Boolean(context?.isRoommate)) {
            const safeName = String(reqTarget?.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const introRegex = new RegExp(
              `^(?:(?:hallo|hey|hi|huhu|guten\\s+tag|oh|na\\s+du)[\\s,!.]*)*(?:ich\\s+bin|mein\\s+name\\s+ist)\\s+${safeName}\\b[^.!?]*[.!?]?\\s*`,
              'i'
            );
            const stripped = reply
              .replace(introRegex, '')
              .replace(/^(?:schön,?\s*dich\s*kennenzulernen|wollen\s*wir\s*uns\s*kennenlernen|wie\s*heißt\s*du)[^.!?]*[.!?]?\s*/gi, '')
              .trim();
            reply = stripped || 'Klar, worüber wollen wir reden? Hier zu Hause ist gerade alles gemütlich!';
          }
          if (!reply) {
            lastError = new Error('Leere Antwort vom Sprachmodell erhalten.');
            continue;
          }

          res.json({
            reply,
            agreesToMoveIn: Boolean(context?.isRoommate) ? false : Boolean(parsed.agreesToMoveIn)
          });
          return;
        } catch (err: any) {
          lastError = err;
          const status = getErrorStatus(err);
          const msgUpper = String(err?.message || '').toUpperCase();
          if (isAuthOrKeyError(err)) {
            sawAuthKeyErr = true;
            console.warn(`[npc-chat] ${modelName} auth/key error (${status}):`, err?.message || err);
            break outerLoop;
          }
          if (status === 429 || msgUpper.includes('RESOURCE_EXHAUSTED') || msgUpper.includes('QUOTA')) {
            sawQuotaErr = true;
            if (modelName === 'gemini-4-hydrogen') {
              hydrogenQuotaBlockedUntil = Date.now() + 120_000;
              console.warn(`[npc-chat] ${modelName} quota exceeded, switching model.`);
              break;
            }
          }
          const transient = isTransientGeminiError(err);
          console.warn(`[npc-chat] ${modelName} attempt ${attempt + 1} failed (${status}):`, err?.message || err);
          if (!transient) {
            break outerLoop;
          }
        }
      }
    }

    const status = getErrorStatus(lastError);
    const errMsgUpper = String(lastError?.message || '').toUpperCase();
    const isOverload = status === 503 || status === 504 || errMsgUpper.includes('UNAVAILABLE') || errMsgUpper.includes('DEADLINE_EXCEEDED');
    const isQuotaErr = sawQuotaErr || status === 429 || errMsgUpper.includes('RESOURCE_EXHAUSTED') || errMsgUpper.includes('QUOTA');
    const friendlyErr = isOverload
      ? 'Hier ist gerade ganz schön viel Trubel – frag einfach gleich noch einmal!'
      : 'Ich habe dich kurz nicht verstanden – magst du das noch einmal sagen?';
    res.status(status >= 400 && status < 600 ? status : 503).json({
      error: friendlyErr,
      code: sawAuthKeyErr ? 'INVALID_API_KEY' : (isQuotaErr ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_UPSTREAM_ERROR')
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Nicht gefunden', code: 'NOT_FOUND' });
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Nicht gefunden' });
        return;
      }
      if (req.method !== 'GET') {
        next();
        return;
      }
      if (fs.existsSync(path.join(distDir, 'index.html'))) {
        res.sendFile(path.join(distDir, 'index.html'));
      } else {
        res.status(500).send('Build output missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
