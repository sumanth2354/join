import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api from "@/lib/api";

const GoogleAuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleGoogleCallback = async () => {
      try {
        const code = searchParams.get("code");
        const error = searchParams.get("error");

        if (error) {
          setError("Google OAuth was cancelled or failed");
          setIsProcessing(false);
          return;
        }

        if (!code) {
          setError("No authorization code received from Google");
          setIsProcessing(false);
          return;
        }

        // Exchange the code for user data via our backend
        const response = await fetch(`${api.googleAuth}/callback`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ code }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Store the token and user data
          localStorage.setItem("token", data.token);
          localStorage.setItem("user", JSON.stringify(data.user));
          localStorage.setItem("userId", data.user.id);

          toast.success(`Welcome, ${data.user.name}!`);
          
          // Redirect based on user role
          if (data.user.role === "admin") {
            navigate("/admin");
          } else {
            navigate("/dashboard");
          }
        } else {
          setError(data.message || "Failed to authenticate with Google");
          setIsProcessing(false);
        }
      } catch (error) {
        console.error("Google OAuth callback error:", error);
        setError("Failed to process Google authentication");
        setIsProcessing(false);
      }
    };

    handleGoogleCallback();
  }, [searchParams, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center space-x-2">
              <div className="h-12 w-12 bg-primary rounded-xl flex items-center justify-center">
                <BookOpen className="h-7 w-7 text-primary-foreground" />
              </div>
              <span className="text-2xl font-bold">Join Nexora</span>
            </Link>
          </div>

          <Card className="border-0 shadow-2xl">
            <CardHeader className="text-center space-y-2">
              <CardTitle className="text-2xl font-bold text-destructive">
                Authentication Failed
              </CardTitle>
              <CardDescription>
                {error}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <Button 
                onClick={() => navigate("/login")} 
                className="w-full"
              >
                Try Again
              </Button>
              
              <div className="text-center">
                <Link to="/" className="text-primary hover:underline">
                  ← Back to home
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2">
            <div className="h-12 w-12 bg-primary rounded-xl flex items-center justify-center">
              <BookOpen className="h-7 w-7 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold">Join Nexora</span>
          </Link>
        </div>

        <Card className="border-0 shadow-2xl">
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-2xl font-bold">
              Processing...
            </CardTitle>
            <CardDescription>
              Completing your Google authentication
            </CardDescription>
          </CardHeader>

          <CardContent className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GoogleAuthCallback; 