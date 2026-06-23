import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Shield, Key, Zap, Globe, Lock, BarChart } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="border-b">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold">
            <Shield className="h-5 w-5" />
            CALA
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            ChatGPT API-Like Access
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Convert your ChatGPT Plus/Pro subscription into a production-ready
            API. Use your existing subscription through a standard OpenAI-compatible
            endpoint.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg">Start Free — 100 Credits</Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline">
                Sign In
              </Button>
            </Link>
          </div>
        </section>

        {/* Features */}
        <section className="border-t bg-muted/50">
          <div className="container mx-auto px-4 py-16">
            <h2 className="text-2xl font-bold text-center mb-12">
              How It Works
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Key className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">1. Get Your API Key</h3>
                <p className="text-sm text-muted-foreground">
                  Sign up and get an API key instantly. 100 free credits
                  included to get started.
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">2. Connect ChatGPT</h3>
                <p className="text-sm text-muted-foreground">
                  Admin adds your ChatGPT Plus/Pro subscription cookies. The
                  system handles TLS, Sentinel, and session management.
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Globe className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">3. Use the API</h3>
                <p className="text-sm text-muted-foreground">
                  Point any OpenAI-compatible client to your CALA endpoint.
                  Works with Python, Node.js, curl, and more.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Code Example */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold text-center mb-8">
            OpenAI-Compatible
          </h2>
          <div className="mx-auto max-w-2xl rounded-lg border bg-muted p-6">
            <pre className="text-sm overflow-x-auto">
              <code>{`import openai

client = openai.OpenAI(
    api_key="cala_YOUR_API_KEY",
    base_url="https://your-cala-instance.com/v1"
)

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello!"}]
)

print(response.choices[0].message.content)`}</code>
            </pre>
          </div>
        </section>

        {/* Security */}
        <section className="border-t bg-muted/50">
          <div className="container mx-auto px-4 py-16">
            <h2 className="text-2xl font-bold text-center mb-12">
              Built for Production
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Lock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Secure</h3>
                <p className="text-sm text-muted-foreground">
                  API keys are bcrypt-hashed. Cookies are AES-256-GCM
                  encrypted at rest. TLS everywhere.
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <BarChart className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Trackable</h3>
                <p className="text-sm text-muted-foreground">
                  Full usage analytics per user, model, and endpoint. Track
                  costs and set credit limits.
                </p>
              </div>
              <div className="text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Multi-Tenant</h3>
                <p className="text-sm text-muted-foreground">
                  Role-based access control. Admin and member roles with
                  per-organization credit management.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          CALA — ChatGPT API-Like Access
        </div>
      </footer>
    </div>
  );
}
