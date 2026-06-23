"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Check, MessageSquare, ImageIcon, Wand2 } from "lucide-react";

function CodeBlock({ code, language = "bash" }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        className="absolute top-2 right-2 h-7 px-2"
        onClick={handleCopy}
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      </Button>
      <pre className="rounded-md bg-muted p-4 overflow-x-auto text-sm font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function ApiDocsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">API Documentation</h1>
        <p className="text-muted-foreground">
          Use your CALA API key to access ChatGPT models. Compatible with OpenAI SDK.
        </p>
      </div>

      {/* Base URL & Auth */}
      <Card>
        <CardHeader>
          <CardTitle>Base URL & Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-1">Base URL</p>
            <CodeBlock code="http://localhost:3000/v1" />
          </div>
          <div>
            <p className="text-sm font-medium mb-1">Authentication</p>
            <p className="text-sm text-muted-foreground mb-2">
              Pass your API key in the Authorization header:
            </p>
            <CodeBlock code='Authorization: Bearer cala_YOUR_API_KEY_HERE' />
          </div>
        </CardContent>
      </Card>

      {/* Endpoints */}
      <Tabs defaultValue="text" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="text" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Text Generation
          </TabsTrigger>
          <TabsTrigger value="text-to-image" className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Text-to-Image
          </TabsTrigger>
          <TabsTrigger value="image-to-image" className="flex items-center gap-2">
            <Wand2 className="h-4 w-4" />
            Image-to-Image
          </TabsTrigger>
        </TabsList>

        {/* TEXT GENERATION */}
        <TabsContent value="text" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>Chat Completions</CardTitle>
                <Badge>POST /v1/chat/completions</Badge>
              </div>
              <CardDescription>
                Generate text responses using ChatGPT models. Supports streaming.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">cURL</p>
                <CodeBlock code={`curl http://localhost:3000/v1/chat/completions \\
  -H "Authorization: Bearer cala_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "auto/fast",
    "messages": [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Write a haiku about programming."}
    ],
    "temperature": 0.7,
    "max_tokens": 200
  }'`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Python (OpenAI SDK)</p>
                <CodeBlock language="python" code={`import openai

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="http://localhost:3000/v1"
)

response = client.chat.completions.create(
    model="auto/fast",
    messages=[
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user", "content": "Write a haiku about programming."}
    ],
    temperature=0.7,
    max_tokens=200
)

print(response.choices[0].message.content)`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Streaming</p>
                <CodeBlock language="python" code={`import openai

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="http://localhost:3000/v1"
)

stream = client.chat.completions.create(
    model="auto/fast",
    messages=[
        {"role": "user", "content": "Tell me a story."}
    ],
    stream=True
)

for chunk in stream:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Response</p>
                <CodeBlock language="json" code={`{
  "id": "chatcmpl-abc123",
  "object": "chat.completion",
  "model": "deepseek-v4-flash",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Bugs in the night\\nSemicolon saves the day\\nCode compiles at last"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 25,
    "completion_tokens": 18,
    "total_tokens": 43
  }
}`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Available Models</p>
                <div className="flex flex-wrap gap-2">
                  {["auto/fast", "auto/best-coding", "auto/best-reasoning", "auto/claude-sonnet", "oc/deepseek-v4-flash-free", "tllm/GPT_5_4", "tllm/claude_sonnet_4"].map((m) => (
                    <Badge key={m} variant="outline">{m}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TEXT-TO-IMAGE */}
        <TabsContent value="text-to-image" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>Image Generation</CardTitle>
                <Badge>POST /v1/images/generations</Badge>
              </div>
              <CardDescription>
                Generate images from text descriptions using ChatGPT&apos;s image models.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">cURL</p>
                <CodeBlock code={`curl http://localhost:3000/v1/images/generations \\
  -H "Authorization: Bearer cala_YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-image-1",
    "prompt": "A sunset over a tropical beach with palm trees, photorealistic",
    "n": 1,
    "size": "1024x1024"
  }'`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Python (OpenAI SDK)</p>
                <CodeBlock language="python" code={`import openai
import base64
from pathlib import Path

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="http://localhost:3000/v1"
)

response = client.images.generate(
    model="gpt-image-1",
    prompt="A sunset over a tropical beach with palm trees, photorealistic",
    n=1,
    size="1024x1024"
)

# Save the image
image_data = response.data[0].b64_json
if image_data:
    image_bytes = base64.b64decode(image_data)
    Path("output.png").write_bytes(image_bytes)
    print("Image saved to output.png")
else:
    print("URL:", response.data[0].url)`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">JavaScript</p>
                <CodeBlock language="javascript" code={`const response = await fetch("http://localhost:3000/v1/images/generations", {
  method: "POST",
  headers: {
    "Authorization": "Bearer cala_YOUR_API_KEY",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    model: "gpt-image-1",
    prompt: "A futuristic cityscape at night, cyberpunk style",
    n: 1,
    size: "1024x1024"
  })
});

const data = await response.json();
console.log("Image URL:", data.data[0].url);`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Parameters</p>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted">
                        <th className="p-2 text-left font-medium">Parameter</th>
                        <th className="p-2 text-left font-medium">Type</th>
                        <th className="p-2 text-left font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">model</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Model to use (e.g., <code>gpt-image-1</code>)</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">prompt</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Text description of the image to generate</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">n</td>
                        <td className="p-2">integer</td>
                        <td className="p-2">Number of images to generate (1-4)</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-mono text-xs">size</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Image size: <code>1024x1024</code>, <code>1024x1792</code>, <code>1792x1024</code></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* IMAGE-TO-IMAGE */}
        <TabsContent value="image-to-image" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>Image Editing</CardTitle>
                <Badge>POST /v1/images/edits</Badge>
              </div>
              <CardDescription>
                Edit or transform existing images using a text prompt. Upload an image and describe the changes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">cURL</p>
                <CodeBlock code={`curl http://localhost:3000/v1/images/edits \\
  -H "Authorization: Bearer cala_YOUR_API_KEY" \\
  -F "image=@/path/to/input.png" \\
  -F "prompt=Add a rainbow in the sky" \\
  -F "model=gpt-image-1" \\
  -F "n=1" \\
  -F "size=1024x1024"`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Python (OpenAI SDK)</p>
                <CodeBlock language="python" code={`import openai

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="http://localhost:3000/v1"
)

# Edit an existing image
response = client.images.edit(
    model="gpt-image-1",
    image=open("/path/to/input.png", "rb"),
    prompt="Add a rainbow in the sky behind the mountains",
    n=1,
    size="1024x1024"
)

print("Edited image URL:", response.data[0].url)`} />
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Use Cases</p>
                <div className="grid gap-2 md:grid-cols-2">
                  {[
                    { title: "Style Transfer", desc: "Convert a photo to watercolor, oil painting, or anime style" },
                    { title: "Background Change", desc: "Replace or modify the background of an image" },
                    { title: "Object Removal", desc: "Remove unwanted objects from a photo" },
                    { title: "Enhancement", desc: "Enhance image quality, lighting, or colors" },
                  ].map((use) => (
                    <div key={use.title} className="rounded-md border p-3">
                      <p className="text-sm font-medium">{use.title}</p>
                      <p className="text-xs text-muted-foreground">{use.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Parameters</p>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted">
                        <th className="p-2 text-left font-medium">Parameter</th>
                        <th className="p-2 text-left font-medium">Type</th>
                        <th className="p-2 text-left font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">image</td>
                        <td className="p-2">file</td>
                        <td className="p-2">The image to edit (PNG, up to 4MB)</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">prompt</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Text description of the desired edit</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">model</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Model to use (e.g., <code>gpt-image-1</code>)</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2 font-mono text-xs">n</td>
                        <td className="p-2">integer</td>
                        <td className="p-2">Number of edited images (1-4)</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-mono text-xs">size</td>
                        <td className="p-2">string</td>
                        <td className="p-2">Output size: <code>1024x1024</code>, <code>1024x1792</code>, <code>1792x1024</code></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Image Storage & Response Flow */}
      <Card>
        <CardHeader>
          <CardTitle>How Image Generation Works</CardTitle>
          <CardDescription>
            Understanding the response flow and image storage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-muted p-4">
            <p className="text-sm font-medium mb-2">Response Flow:</p>
            <code className="text-xs">
              {`Your App → CALA → OmniRoute → ChatGPT → Image Generated
ChatGPT returns image → OmniRoute → CALA → Your App receives URL/base64`}
            </code>
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Image Response Format</p>
            <CodeBlock language="json" code={`{
  "created": 1234567890,
  "data": [
    {
      "url": "https://temporary-link/image.png",
      "b64_json": "base64-encoded-image-data...",
      "revised_prompt": "A sunset over a tropical beach..."
    }
  ]
}`} />
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Saving Images (Python)</p>
            <CodeBlock language="python" code={`import openai
import base64
from pathlib import Path

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="http://localhost:3000/v1"
)

response = client.images.generate(
    model="gpt-image-1",
    prompt="A sunset over a tropical beach",
    n=1,
    size="1024x1024"
)

# Option 1: Save from URL (download)
import urllib.request
url = response.data[0].url
urllib.request.urlretrieve(url, "sunset.png")
print("Saved from URL")

# Option 2: Save from base64 (no download needed)
b64_data = response.data[0].b64_json
if b64_data:
    image_bytes = base64.b64decode(b64_data)
    Path("sunset.png").write_bytes(image_bytes)
    print("Saved from base64")`} />
          </div>

          <div className="rounded-md border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-950">
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
              Important: URLs are temporary
            </p>
            <p className="text-xs text-yellow-700 dark:text-yellow-300">
              Image URLs expire in ~1 hour. Always save the image locally if you need to keep it.
              CALA does not store images — they are passed through directly to your app.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Check Generation Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Check Image Generation Status</CardTitle>
            <Badge>GET /v1/images/status</Badge>
          </div>
          <CardDescription>
            View your image generation history and statistics.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">cURL</p>
            <CodeBlock code={`curl http://localhost:3000/v1/images/status \\
  -H "Authorization: Bearer cala_YOUR_API_KEY"`} />
          </div>

          <div>
            <p className="text-sm font-medium mb-2">Response</p>
            <CodeBlock language="json" code={`{
  "stats": {
    "totalRequests": 42,
    "successful": 40,
    "failed": 2,
    "totalCredits": 42
  },
  "recent": [
    {
      "id": "abc-123",
      "endpoint": "/v1/images/generations",
      "model": "gpt-image-1",
      "statusCode": 200,
      "latencyMs": 8500,
      "creditsUsed": 1,
      "createdAt": "2026-06-22T10:30:00Z"
    }
  ]
}`} />
          </div>
        </CardContent>
      </Card>

      {/* Error Codes */}
      <Card>
        <CardHeader>
          <CardTitle>Error Codes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted">
                  <th className="p-2 text-left font-medium">Status</th>
                  <th className="p-2 text-left font-medium">Type</th>
                  <th className="p-2 text-left font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="p-2"><Badge variant="outline">401</Badge></td>
                  <td className="p-2 font-mono text-xs">auth_error</td>
                  <td className="p-2">Missing or invalid API key</td>
                </tr>
                <tr className="border-b">
                  <td className="p-2"><Badge variant="outline">402</Badge></td>
                  <td className="p-2 font-mono text-xs">billing_error</td>
                  <td className="p-2">Insufficient credits</td>
                </tr>
                <tr className="border-b">
                  <td className="p-2"><Badge variant="outline">429</Badge></td>
                  <td className="p-2 font-mono text-xs">rate_limit_error</td>
                  <td className="p-2">Too many requests (max 60/min)</td>
                </tr>
                <tr>
                  <td className="p-2"><Badge variant="outline">502</Badge></td>
                  <td className="p-2 font-mono text-xs">server_error</td>
                  <td className="p-2">Upstream provider error</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
