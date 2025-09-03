import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Users } from "lucide-react";
import { Link } from "react-router-dom";

export const HeroSection = () => {

  return (
    <section className="relative py-16 md:py-24 hero-gradient overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/2 left-1/4 w-2 h-2 bg-primary rounded-full animate-ping"></div>
        <div className="absolute top-1/3 right-1/3 w-1 h-1 bg-accent rounded-full animate-ping delay-1000"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          {/* Left Content */}
          <div className="space-y-6 md:space-y-8 text-center lg:text-left">
            <div className="space-y-4 md:space-y-6">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-xs md:text-sm px-3 py-1 hover:scale-105 transition-transform duration-300">
                🚀 New: AI-Powered Learning Paths
              </Badge>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                Master New Skills with
                <span className="gradient-text block mt-2 transform hover:scale-105 transition-transform duration-500">Join Nexora</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Transform your career with our comprehensive online learning platform. 
                Learn from industry experts and earn recognized certifications.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button asChild size="lg" className="text-base md:text-lg px-6 md:px-8 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transform hover:scale-105 transition-all duration-300">
                <Link to="/courses">
                  <span className="mr-2">▶️</span>
                  Start Learning
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-base md:text-lg px-6 md:px-8 border-primary/20 hover:bg-primary/5 hover:border-primary/30 transform hover:scale-105 transition-all duration-300">
                <Link to="/about">
                  Learn More
                </Link>
              </Button>
            </div>

            {/* Enhanced Stats */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start space-y-4 sm:space-y-0 sm:space-x-8 pt-6">
              <div className="flex items-center space-x-2 group">
                <div className="p-2 bg-primary/10 rounded-full group-hover:bg-primary/20 transition-colors duration-300">
                  <Users className="h-4 md:h-5 w-4 md:w-5 text-primary" />
                </div>
                <span className="font-semibold text-sm md:text-base">50,000+ Students</span>
              </div>
              <div className="flex items-center space-x-2 group">
                <div className="p-2 bg-amber-500/10 rounded-full group-hover:bg-amber-500/20 transition-colors duration-300">
                  <Star className="h-4 md:h-5 w-4 md:w-5 text-amber-500" />
                </div>
                <span className="font-semibold text-sm md:text-base">4.9/5 Rating</span>
              </div>
            </div>
          </div>

          {/* Enhanced Video Section */}
          <div className="relative group">
            <div className="relative aspect-video card-gradient rounded-2xl md:rounded-3xl border border-primary/10 shadow-2xl shadow-primary/10 overflow-hidden transform hover:scale-105 transition-all duration-500">
              <iframe
                src="https://www.youtube.com/embed/QTc9i3uEsng?si=gPKuwrGYZfh3vPeP&autoplay=1&mute=1&controls=1&rel=0&showinfo=0&modestbranding=1"
                className="w-full h-full border-0"
                title="Join Nexora Introduction Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />



              {/* Video Info Badge */}
              <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs md:text-sm flex items-center space-x-2">
                <span>🎥</span>
                <span>Join Nexora Intro</span>
              </div>
            </div>
            


            {/* 3D Floating Elements */}
            <div className="absolute -bottom-4 -left-4 md:-bottom-6 md:-left-6 bg-card/95 backdrop-blur-sm border border-primary/10 rounded-xl p-3 md:p-4 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hidden sm:block">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center animate-pulse">
                  <span className="text-green-600 font-semibold text-sm">✓</span>
                </div>
                <div>
                  <p className="font-semibold text-xs md:text-sm">Course Completed</p>
                  <p className="text-muted-foreground text-xs">Advanced Video Editing</p>
                </div>
              </div>
            </div>

            <div className="absolute -top-4 -right-4 md:-top-6 md:-right-6 bg-card/95 backdrop-blur-sm border border-primary/10 rounded-xl p-3 md:p-4 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 hidden sm:block">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center">
                  <Star className="h-4 w-4 md:h-5 md:w-5 text-amber-500 animate-spin" style={{animationDuration: '3s'}} />
                </div>
                <div>
                  <p className="font-semibold text-xs md:text-sm">5.0 Rating</p>
                  <p className="text-muted-foreground text-xs">Mobile Video Editing</p>
                </div>
              </div>
            </div>

            {/* Additional 3D Elements */}
            <div className="absolute top-1/2 -right-8 w-4 h-4 bg-accent/30 rounded-full animate-bounce delay-500 hidden lg:block"></div>
            <div className="absolute bottom-1/4 -left-8 w-3 h-3 bg-primary/40 rounded-full animate-bounce delay-1000 hidden lg:block"></div>
          </div>
        </div>
      </div>
    </section>
  );
};
