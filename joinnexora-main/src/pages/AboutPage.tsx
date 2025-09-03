
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Target, Award, Globe, Heart, Sparkles, TrendingUp, BookOpen, Calendar, Lightbulb, Rocket, Shield, Code, Palette, Megaphone, Brain, Languages, Briefcase, UserCheck, Instagram, Youtube, ExternalLink } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const AboutPage = () => {
  const learningTracks = [
    {
      icon: <Palette className="h-8 w-8 text-purple-500" />,
      title: "Graphic Design & Video Editing",
      description: "Master creative tools like Photoshop, Canva, Premiere Pro, and CapCut. Learn to design social media posts, logos, marketing materials, edit videos, create reels, and build brand assets.",
      color: "from-purple-500/10 to-pink-500/10",
      borderColor: "border-purple-500/20"
    },
    {
      icon: <Code className="h-8 w-8 text-blue-500" />,
      title: "Coding & Web Development",
      description: "Build websites, apps, and digital solutions from scratch. Learn front-end and back-end development using modern languages and frameworks like HTML, CSS, JavaScript, React, and more.",
      color: "from-blue-500/10 to-cyan-500/10",
      borderColor: "border-blue-500/20"
    },
    {
      icon: <Megaphone className="h-8 w-8 text-green-500" />,
      title: "Digital Marketing & SEO",
      description: "Grow brands, generate leads, and run effective campaigns. Learn performance marketing, SEO, email marketing, ad management, and content creation to stand out in the digital world.",
      color: "from-green-500/10 to-emerald-500/10",
      borderColor: "border-green-500/20"
    },
    {
      icon: <Brain className="h-8 w-8 text-orange-500" />,
      title: "AI, Tech & Future Skills",
      description: "Stay ahead of the curve with AI-powered tools, automation, and emerging tech. Learn how to use ChatGPT, build AI workflows, and understand basic machine learning and data analysis.",
      color: "from-orange-500/10 to-red-500/10",
      borderColor: "border-orange-500/20"
    },
    {
      icon: <Languages className="h-8 w-8 text-indigo-500" />,
      title: "Languages & Communication",
      description: "Strengthen your communication with spoken English, business writing, and regional/foreign language learning. Great for interviews, presentations, and professional conversations.",
      color: "from-indigo-500/10 to-purple-500/10",
      borderColor: "border-indigo-500/20"
    },
    {
      icon: <Briefcase className="h-8 w-8 text-teal-500" />,
      title: "Business, Finance & Entrepreneurship",
      description: "Understand how to start and scale a business, manage finances, and market products or services. Learn freelancing, startup strategy, investment basics, and money management skills.",
      color: "from-teal-500/10 to-cyan-500/10",
      borderColor: "border-teal-500/20"
    }
  ];

  const targetAudience = [
    "Students seeking real-world skills during or after graduation to enhance their career prospects",
    "Working professionals who want to upskill and grow in their careers with practical knowledge",
    "Freelancers aiming to offer high-value services and earn independently in the digital economy",
    "Entrepreneurs building their digital presence and managing teams for business growth",
    "Creators & Influencers looking to level up their content and reach wider audiences",
    "Anyone with a desire to learn and grow in the modern world through skill development"
  ];

  const team = [
    {
      name: "Sai Charan",
      role: "GROWTH COACH, Co-Founder",
      image: "https://i.postimg.cc/50GgCcS8/sai-charan.jpg",
      description: "Content Marketing Expert with 2 years of professional experience and over 7 years of hands-on content creation.",
      gradient: "from-purple-500/10 to-pink-500/10",
      instagram: "https://www.instagram.com/telgrowth/",
      youtube: "https://www.youtube.com/@telgrowth"
    },
    {
      name: "Siva Kumar",
      role: "VIDEO EDITOR, Co-Founder",
      image: "https://i.postimg.cc/Xvr4j4ZW/siva.jpg",
      description: "A passionate Video Editor and Content Creator with 2 years of experience",
      gradient: "from-blue-500/10 to-cyan-500/10",
      instagram: "https://www.instagram.com/thecreator_shiva/",
      youtube: "https://www.youtube.com/@HelloShiva8"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Startup Journey Hero - KEEPING THIS SECTION AS REQUESTED */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        {/* Dynamic Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,hsl(var(--primary))_0%,transparent_50%),radial-gradient(circle_at_80%_20%,hsl(var(--secondary))_0%,transparent_50%)] opacity-10"></div>
          <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,hsl(var(--primary)/5%)_25%,hsl(var(--primary)/5%)_50%,transparent_50%,transparent_75%,hsl(var(--primary)/5%)_75%)] bg-[size:20px_20px] animate-pulse"></div>
          <div className="absolute top-10 left-10 w-2 h-2 bg-primary rounded-full animate-ping"></div>
          <div className="absolute top-32 right-20 w-1 h-1 bg-secondary rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
          <div className="absolute bottom-20 left-1/4 w-1.5 h-1.5 bg-accent rounded-full animate-ping" style={{ animationDelay: '2s' }}></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <div className="text-center mb-16">
              <div className="inline-flex items-center gap-3 bg-primary/10 backdrop-blur-sm border border-primary/20 rounded-full px-8 py-4 mb-8 animate-fade-in">
                <div className="relative">
                  <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                  <div className="absolute inset-0 h-5 w-5 text-primary animate-ping opacity-20">
                    <Sparkles className="h-full w-full" />
                  </div>
                </div>
                <span className="text-primary font-semibold">Fresh. Ambitious. Growing.</span>
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              
              <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight">
                <span className="block mb-2 text-muted-foreground text-lg md:text-xl font-normal">The journey that started in</span>
                <span className="bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-fade-in">
                  2024
                </span>
                <span className="block mt-4 text-3xl md:text-5xl lg:text-6xl">
                  Small Team,
                  <span className="block bg-gradient-to-r from-secondary via-primary to-accent bg-clip-text text-transparent">
                    Big Dreams
                  </span>
                </span>
              </h1>
              
              <div className="max-w-4xl mx-auto space-y-6">
                <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed animate-fade-in" style={{ animationDelay: '200ms' }}>
                  We're a small but passionate team that launched this year with one mission: 
                  <span className="block mt-2 text-primary font-medium">Make quality education accessible to everyone.</span>
                </p>
                
                <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-lg animate-fade-in" style={{ animationDelay: '400ms' }}>
                  <div className="flex items-center gap-2 bg-background/60 backdrop-blur-sm border border-primary/20 rounded-full px-6 py-3">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span className="text-muted-foreground">Founded in 2024</span>
                  </div>
                  <div className="flex items-center gap-2 bg-background/60 backdrop-blur-sm border border-secondary/20 rounded-full px-6 py-3">
                    <Users className="h-5 w-5 text-secondary" />
                    <span className="text-muted-foreground">Small but mighty team</span>
                  </div>
                  <div className="flex items-center gap-2 bg-background/60 backdrop-blur-sm border border-accent/20 rounded-full px-6 py-3">
                    <Rocket className="h-5 w-5 text-accent" />
                    <span className="text-muted-foreground">Growing fast</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Achievement Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-12 max-w-4xl mx-auto">
              {[
                { number: "5+", label: "Team Members", icon: <Users className="h-6 w-6" /> },
                { number: "50+", label: "Courses Created", icon: <BookOpen className="h-6 w-6" /> },
                { number: "1K+", label: "Early Students", icon: <TrendingUp className="h-6 w-6" /> },
                { number: "4.8", label: "Average Rating", icon: <Award className="h-6 w-6" /> }
              ].map((stat, index) => (
                <div key={stat.label} className="text-center group animate-fade-in" style={{ animationDelay: `${600 + index * 100}ms` }}>
                  <div className="p-4 bg-primary/10 rounded-2xl w-fit mx-auto mb-4 group-hover:bg-primary/20 transition-colors duration-300 group-hover:scale-110 transform">
                    <div className="text-primary">
                      {stat.icon}
                    </div>
                  </div>
                  <div className="text-3xl md:text-4xl font-bold gradient-text mb-2">{stat.number}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Join Nexora Section */}
      <section className="py-20 bg-gradient-to-b from-background to-muted/10">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
                <Sparkles className="h-4 w-4 mr-2" />
                About Join Nexora
              </Badge>
              <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text">
                Learn Skills. Build Careers. Transform Lives.
              </h2>
              <p className="text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
                Welcome to Join Nexora – a next-generation online learning platform designed to equip 
                individuals with practical, job-ready skills to succeed in today's competitive, fast-changing world.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <div className="card-gradient rounded-2xl p-8 border border-primary/10 shadow-xl">
                  <h3 className="text-2xl font-bold mb-4 text-primary">Bridging the Gap</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    In an era where industries evolve rapidly and traditional education often falls short, 
                    Join Nexora bridges the gap between learning and earning. We've built a powerful, 
                    user-friendly Learning Management System (LMS) that connects learners of all levels with 
                    expert-led courses, hands-on projects, and certification pathways tailored to today's most 
                    in-demand fields.
                  </p>
                </div>
                
                                 <div className="card-gradient rounded-2xl p-8 border border-secondary/10 shadow-xl">
                   <h3 className="text-2xl font-bold mb-4 text-primary">Your Trusted Companion</h3>
                   <p className="text-muted-foreground leading-relaxed">
                     Whether you're looking to level up your career, start freelancing, launch your own business, 
                     or simply learn something new — Join Nexora is your trusted companion on the journey 
                     of growth and self-transformation.
                   </p>
                 </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-3xl blur-3xl"></div>
                <div className="relative bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 rounded-3xl p-8 border border-primary/20">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="text-center p-6 bg-background/60 backdrop-blur-sm rounded-2xl border border-primary/20">
                      <Target className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h4 className="font-semibold mb-2">Practical Skills</h4>
                      <p className="text-sm text-muted-foreground">Real-world applications</p>
                    </div>
                    <div className="text-center p-6 bg-background/60 backdrop-blur-sm rounded-2xl border border-secondary/20">
                      <Rocket className="h-12 w-12 text-secondary mx-auto mb-4" />
                      <h4 className="font-semibold mb-2">Fast Learning</h4>
                      <p className="text-sm text-muted-foreground">Quick skill acquisition</p>
                    </div>
                    <div className="text-center p-6 bg-background/60 backdrop-blur-sm rounded-2xl border border-accent/20">
                      <Award className="h-12 w-12 text-accent mx-auto mb-4" />
                      <h4 className="font-semibold mb-2">Certification</h4>
                      <p className="text-sm text-muted-foreground">Industry-recognized</p>
                    </div>
                    <div className="text-center p-6 bg-background/60 backdrop-blur-sm rounded-2xl border border-primary/20">
                      <Globe className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h4 className="font-semibold mb-2">Global Access</h4>
                      <p className="text-sm text-muted-foreground">Learn from anywhere</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What You Can Learn Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
              <BookOpen className="h-4 w-4 mr-2" />
              Learning Tracks
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text">
              What You Can Learn at Join Nexora
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Our learning tracks are designed to be practical, flexible, and future-focused, 
              helping you gain real skills that deliver real results.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {learningTracks.map((track, index) => (
              <Card key={index} className={`card-gradient border ${track.borderColor} hover:shadow-xl transition-all duration-300 transform hover:scale-105 group`}>
                <CardContent className="p-8">
                  <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${track.color} p-4 group-hover:scale-110 transition-transform duration-300`}>
                    {track.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-4 text-center group-hover:text-primary transition-colors duration-300">
                    {track.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-center">
                    {track.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Who is Join Nexora For Section */}
      <section className="py-20 bg-gradient-to-b from-muted/10 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
                <UserCheck className="h-4 w-4 mr-2" />
                Target Audience
              </Badge>
              <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text">
                Who is Join Nexora For?
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {targetAudience.map((audience, index) => (
                <div key={index} className="group">
                  <div className="flex items-start space-x-4 p-6 bg-background/60 backdrop-blur-sm border border-primary/20 rounded-2xl hover:shadow-lg transition-all duration-300 transform hover:scale-105">
                    <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                    </div>
                    <p className="text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors duration-300">
                      {audience}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Our Vision Section */}
      <section className="py-20 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
              <Target className="h-4 w-4 mr-2" />
              Our Vision
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold mb-8 gradient-text">
              To empower millions of learners across the globe through accessible, high-quality, and skill-based education.
            </h2>
            <div className="card-gradient rounded-3xl p-12 border border-primary/10 shadow-2xl">
              <p className="text-xl text-muted-foreground leading-relaxed mb-8">
                We aim to become the go-to platform where people don't just watch videos — they build 
                careers, launch projects, and change lives.
              </p>
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-3 bg-primary/10 backdrop-blur-sm border border-primary/20 rounded-full px-8 py-4">
                  <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                  <span className="text-primary font-semibold">Transforming Education, One Skill at a Time</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section - Updated with 2 members and social icons */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
              <Users className="h-4 w-4 mr-2" />
              Leadership Team
            </Badge>
            <h2 className="text-4xl md:text-5xl font-bold gradient-text">Meet Our Team</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto">
            {team.map((member, index) => (
              <Card key={index} className="text-center card-gradient border-primary/10 hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                <CardContent className="p-8">
                  <div className={`w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br ${member.gradient} p-2`}>
                    <img 
                      src={member.image} 
                      alt={member.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <h3 className="text-xl font-semibold mb-1 hover:text-primary transition-colors duration-300">{member.name}</h3>
                  <p className="text-primary font-medium mb-3">{member.role}</p>
                  <p className="text-muted-foreground text-sm leading-relaxed mb-6">{member.description}</p>
                  
                  {/* Social Media Icons */}
                  <div className="flex justify-center space-x-4">
                    <a 
                      href={member.instagram} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="p-3 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-full hover:from-pink-500/20 hover:to-purple-500/20 transition-all duration-300 transform hover:scale-110 group"
                    >
                      <Instagram className="h-5 w-5 text-pink-500 group-hover:text-pink-600 transition-colors duration-300" />
                    </a>
                    <a 
                      href={member.youtube} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="p-3 bg-gradient-to-r from-red-500/10 to-orange-500/10 rounded-full hover:from-red-500/20 hover:to-orange-500/20 transition-all duration-300 transform hover:scale-110 group"
                    >
                      <Youtube className="h-5 w-5 text-red-500 group-hover:text-red-600 transition-colors duration-300" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutPage;
