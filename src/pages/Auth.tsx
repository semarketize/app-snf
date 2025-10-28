import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import logoAppSnf from "@/assets/logo-app-snf-2.webp";

// Validation schemas
const signInSchema = z.object({
  email: z.string().email("Email inválido").max(255, "Email muito longo"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
});

const signUpSchema = z.object({
  email: z.string().email("Email inválido").max(255, "Email muito longo"),
  password: z.string().min(8, "Senha deve ter no mínimo 8 caracteres"),
  fullName: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100, "Nome muito longo"),
});

// Safe error messages
const ERROR_MESSAGES: Record<string, string> = {
  "Invalid login credentials": "Email ou senha incorretos",
  "User already registered": "Este email já está cadastrado",
  "Email not confirmed": "Por favor, confirme seu email antes de fazer login",
  "Invalid email": "Email inválido",
};

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate input
    try {
      signInSchema.parse({ email, password });
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast.error("Dados inválidos", {
          description: err.errors[0].message,
        });
        return;
      }
    }
    
    setLoading(true);
    
    const { error } = await signIn(email, password);
    
    if (error) {
      const safeMessage = ERROR_MESSAGES[error.message] || "Erro ao fazer login. Tente novamente.";
      toast.error("Erro ao fazer login", {
        description: safeMessage,
      });
      setLoading(false);
      return;
    }
    
    toast.success("Login realizado com sucesso!");
    navigate("/");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate input
    try {
      signUpSchema.parse({ email, password, fullName });
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast.error("Dados inválidos", {
          description: err.errors[0].message,
        });
        return;
      }
    }
    
    setLoading(true);
    
    const { error } = await signUp(email, password, fullName);
    
    if (error) {
      const safeMessage = ERROR_MESSAGES[error.message] || "Erro ao criar conta. Tente novamente.";
      toast.error("Erro ao criar conta", {
        description: safeMessage,
      });
      setLoading(false);
      return;
    }
    
    toast.success("Conta criada com sucesso!", {
      description: "Você já pode fazer login",
    });
    setEmail("");
    setPassword("");
    setFullName("");
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-primary p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto mb-2">
            <img 
              src={logoAppSnf} 
              alt="App SNF Logo" 
              className="h-16 w-auto mx-auto"
              width="256"
              height="64"
              loading="eager"
            />
          </div>
          <CardDescription>
            Faça login ou crie sua conta para começar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Criar Conta</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Entrar
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullname">Nome Completo</Label>
                  <Input
                    id="fullname"
                    type="text"
                    placeholder="Seu Nome Completo"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Senha</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Criar Conta
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
