"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Play, Loader2, Copy, Check, Trash2 } from "lucide-react";

type Endpoint = "chat" | "models" | "images";

const ENDPOINTS: Record<Endpoint, { label: string; method: string; path: string }> = {
  chat: { label: "Chat Completions", method: "POST", path: "/v1/chat/completions" },
  models: { label: "List Models", method: "GET", path: "/v1/models" },
  images: { label: "Image Generation", method: "POST", path: "/v1/images/generations" },
};

const DEFAULT_BODIES: Record<Endpoint, string> = {
  chat: JSON.stringify(
    {
      model: "auto/fast",
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Write a haiku about programming." },
      ],
      temperature: 0.7,
      max_tokens: 200,
    },
    null,
    2
  ),
  models: "",
  images: JSON.stringify(
    {
      model: "cgpt-web/gpt-5.5",
      prompt: "A sunset over a tropical beach with palm trees, photorealistic",
      n: 1,
      size: "1024x1024",
    },
    null,
    2
  ),
};

export default function PlaygroundPage() {
  const [endpoint, setEndpoint] = useState<Endpoint>("chat");
  const [body, setBody] = useState(DEFAULT_BODIES.chat);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const responseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBody(DEFAULT_BODIES[endpoint]);
    setResponse("");
    setResponseTime(null);
  }, [endpoint]);

  const handleSend = async () => {
    if (!apiKey.trim()) {
      setResponse('{"error": "Please enter your API key above"}');
      return;
    }

    setLoading(true);
    setResponse("");
    setResponseTime(null);

    const ep = ENDPOINTS[endpoint];
    const start = performance.now();

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${apiKey.trim()}`,
      };

      const init: RequestInit = {
        method: ep.method,
        headers,
      };

      if (ep.method === "POST" && body.trim()) {
        headers["Content-Type"] = "application/json";
        init.body = body;
      }

      const res = await fetch(ep.path, init);
      const elapsed = Math.round(performance.now() - start);
      setResponseTime(elapsed);

      const contentType = res.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let fullText = "";

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n");
            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(data);
                  const delta = parsed.choices?.[0]?.delta?.content;
                  if (delta) {
                    fullText += delta;
                    setResponse(fullText);
                  }
                } catch {
                  // skip malformed chunks
                }
              }
            }
          }
        }
        if (!fullText) {
          setResponse(`[Stream completed — ${elapsed}ms]`);
        }
      } else {
        const text = await res.text();
        setResponse(text);
      }
    } catch (err: any) {
      const elapsed = Math.round(performance.now() - start);
      setResponseTime(elapsed);
      setResponse(`{"error": "${err.message}"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setResponse("");
    setResponseTime(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Playground</h1>
        <p className="text-muted-foreground">
          Test CALA API endpoints directly from the dashboard.
        </p>
      </div>

      {/* API Key Input */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">API Key</CardTitle>
        </CardHeader>
        <CardContent>
          <input
            type="password"
            placeholder="cala_YOUR_API_KEY_HERE"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full rounded-md border bg-muted px-3 py-2 text-sm font-mono"
          />
        </CardContent>
      </Card>

      {/* Endpoint Selector */}
      <div className="flex gap-2">
        {(
          Object.entries(ENDPOINTS) as [Endpoint, (typeof ENDPOINTS)[Endpoint]][]
        ).map(([key, ep]) => (
          <Button
            key={key}
            variant={endpoint === key ? "default" : "outline"}
            onClick={() => setEndpoint(key)}
            className="gap-2"
          >
            <Badge variant={endpoint === key ? "secondary" : "outline"} className="text-xs">
              {ep.method}
            </Badge>
            {ep.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Request */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">Request</CardTitle>
                <Badge variant="outline">{ENDPOINTS[endpoint].method} {ENDPOINTS[endpoint].path}</Badge>
              </div>
              <Button size="sm" onClick={handleSend} disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {loading ? "Sending..." : "Send"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {endpoint !== "models" ? (
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="min-h-[300px] font-mono text-xs"
                placeholder="Request body (JSON)"
              />
            ) : (
              <div className="min-h-[300px] rounded-md border bg-muted p-4 text-sm text-muted-foreground">
                <p>No request body needed — this is a GET request.</p>
                <p className="mt-2">Lists all available models accessible through your API key.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Response */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">Response</CardTitle>
                {responseTime !== null && (
                  <Badge variant="outline">{responseTime}ms</Badge>
                )}
              </div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCopy}
                  disabled={!response}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleClear}
                  disabled={!response}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div
              ref={responseRef}
              className="min-h-[300px] overflow-auto rounded-md border bg-muted p-4 font-mono text-xs whitespace-pre-wrap"
            >
              {loading && !response ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Waiting for response...
                </div>
              ) : response ? (
                response
              ) : (
                <span className="text-muted-foreground">
                  Response will appear here...
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
