
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Mail, Phone, MapPin, Clock, Send, MessageCircle, Sparkles, HeadphonesIcon, Globe, Zap, Shield, CheckCircle, HelpCircle, ChevronDown, ChevronUp, BookOpen, Video, Users, Award, CreditCard, Smartphone } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { toast } from "sonner";
import { api } from "@/lib/api";

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showFAQ, setShowFAQ] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);

  // FAQ Data
  const faqData = [
    {
      question: "What courses do you offer at Join Nexora?",
      answer: "We offer a comprehensive range of courses including Mobile Video Editing, Digital Marketing, Web Development, UI/UX Design, Data Science, and Business Strategy. Our courses are designed for all skill levels from beginners to advanced professionals.",
      icon: <BookOpen className="h-5 w-5" />,
      category: "Courses"
    },
    {
      question: "How does the Mobile Video Editing course work?",
      answer: "Our Mobile Video Editing course is designed to teach you professional video editing skills using just your smartphone. You'll learn to create engaging content for social media, YouTube, and professional projects. The course includes step-by-step tutorials, practical assignments, and real-world examples.",
      icon: <Video className="h-5 w-5" />,
      category: "Video Editing"
    },
    {
      question: "What do I need to get started with video editing?",
      answer: "You only need a smartphone with a decent camera and our course materials. We'll teach you to use free and affordable mobile editing apps. No expensive equipment or prior experience required - we start from the absolute basics!",
      icon: <Smartphone className="h-5 w-5" />,
      category: "Getting Started"
    },
    {
      question: "How long does it take to complete a course?",
      answer: "Course duration varies by complexity. Our Mobile Video Editing course typically takes 4-6 weeks to complete with 2-3 hours of study per week. You can learn at your own pace and have lifetime access to all course materials.",
      icon: <Clock className="h-5 w-5" />,
      category: "Duration"
    },
    {
      question: "Do you provide certificates upon completion?",
      answer: "Yes! Upon successful completion of any course, you'll receive a professional certificate that you can add to your resume, LinkedIn profile, or portfolio. Our certificates are recognized by industry professionals and can help boost your career.",
      icon: <Award className="h-5 w-5" />,
      category: "Certification"
    },
    {
      question: "Can I get a refund if I'm not satisfied?",
      answer: "We offer a 30-day money-back guarantee. If you're not completely satisfied with your course within 30 days of purchase, we'll provide a full refund. We're confident in the quality of our courses and want you to be happy with your learning experience.",
      icon: <CreditCard className="h-5 w-5" />,
      category: "Pricing"
    },
    {
      question: "Is there a community or support system?",
      answer: "Absolutely! You'll have access to our exclusive student community where you can connect with fellow learners, share your projects, and get feedback. Our instructors and support team are also available to help with any questions you have.",
      icon: <Users className="h-5 w-5" />,
      category: "Community"
    },
    {
      question: "What makes Join Nexora different from other platforms?",
      answer: "Join Nexora stands out with our focus on practical, real-world skills, expert instructors with industry experience, comprehensive support system, and our commitment to helping students succeed. We don't just teach theory - we prepare you for actual career opportunities.",
      icon: <Sparkles className="h-5 w-5" />,
      category: "Why Choose Us"
    }
  ];

  // Auto-clear success/error messages after 5 seconds
  useEffect(() => {
    if (submitSuccess || submitError) {
      const timer = setTimeout(() => {
        setSubmitSuccess(null);
        setSubmitError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [submitSuccess, submitError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitSuccess(null);
    setSubmitError(null);
    
    try {
      const res = await fetch(api.contact, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        setSubmitSuccess("✅ Message sent successfully! We'll get back to you within 24 hours.");
        setFormData({ name: "", email: "", subject: "", message: "" });
        toast.success("Message sent successfully!");
      } else {
        setSubmitError(data.message || "❌ Failed to send message. Please try again.");
        toast.error("Failed to send message");
      }
    } catch (error) {
      console.error('Contact form error:', error);
      setSubmitError("❌ Network error. Please check your connection and try again.");
      toast.error("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const toggleFAQ = (index: number) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
  };

  const contactMethods = [
    {
      icon: <Mail className="h-12 w-12" />,
      title: "Email Support",
      subtitle: "Get help via email",
      content: "joinnexora@gmail.com",
      description: "We respond within 1 hour",
      color: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-500/10",
      feature: "Priority Support"
    },
    {
      icon: <MessageCircle className="h-12 w-12" />,
      title: "Live Chat",
      subtitle: "Instant assistance",
      content: "Start chatting now",
      description: "Available 24/7",
      color: "from-green-500 to-emerald-500",
      bgColor: "bg-green-500/10",
      feature: "Real-time Help"
    },
    {
      icon: <Phone className="h-12 w-12" />,
      title: "Phone Support",
      subtitle: "Direct line to experts",
      content: "+91 80965 86174",
      description: "Mon-Fri, 9AM-6PM EST",
      color: "from-purple-500 to-pink-500",
      bgColor: "bg-purple-500/10",
      feature: "Personal Touch"
    }
  ];

  const supportFeatures = [
    {
      icon: <Zap className="h-6 w-6" />,
      title: "Lightning Fast",
      description: "Average response time under 1 hour"
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: "Secure & Private",
      description: "Your data is protected and confidential"
    },
    {
      icon: <CheckCircle className="h-6 w-6" />,
      title: "Expert Solutions",
      description: "Get help from our knowledgeable team"
    },
    {
      icon: <Globe className="h-6 w-6" />,
      title: "Global Support",
      description: "Available worldwide, in multiple languages"
    }
  ];



  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Unique Communication-Focused Hero */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        {/* Dynamic Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,hsl(var(--primary))_0%,transparent_50%)] opacity-10"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,hsl(var(--accent))_0%,transparent_50%)] opacity-10"></div>
          <div className="absolute inset-0 bg-[conic-gradient(from_0deg_at_50%_50%,transparent_0deg,hsl(var(--primary))_20deg,transparent_40deg)] opacity-5"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="text-center mb-20">
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-6">
                <MessageCircle className="h-4 w-4 mr-2" />
                Let's Connect
              </Badge>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-8 leading-tight">
                We're Here to
                <br />
                <span className="bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
                  Help You Succeed
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
                Choose your preferred way to reach out. Our expert support team is ready 
                to assist you with anything you need.
              </p>
            </div>

            {/* Interactive Contact Methods */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-20">
              {contactMethods.map((method, index) => (
                <Card 
                  key={method.title}
                  className="group relative overflow-hidden border-primary/10 hover:border-primary/30 transition-all duration-500 hover:scale-105 cursor-pointer"
                  style={{
                    animationDelay: `${index * 150}ms`,
                    animation: 'fade-in 0.8s ease-out forwards'
                  }}
                >
                  {/* Gradient Background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${method.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}></div>
                  
                  <CardContent className="p-8 relative text-center">
                    {/* Icon */}
                    <div className={`p-6 rounded-3xl ${method.bgColor} group-hover:scale-110 transition-transform duration-300 mx-auto mb-6 w-fit`}>
                      <div className="text-primary">
                        {method.icon}
                      </div>
                    </div>
                    
                    {/* Badge */}
                    <Badge variant="outline" className="mb-4 bg-primary/5 text-primary border-primary/20">
                      {method.feature}
                    </Badge>
                    
                    {/* Content */}
                    <h3 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors duration-300">
                      {method.title}
                    </h3>
                    <p className="text-muted-foreground mb-4">{method.subtitle}</p>
                    
                    <div className="space-y-3">
                      <div className="text-lg font-semibold">{method.content}</div>
                      <div className="text-sm text-muted-foreground">{method.description}</div>
                    </div>
                    

                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Support Features */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {supportFeatures.map((feature, index) => (
                <div key={feature.title} className="text-center group">
                  <div className="p-4 bg-primary/10 rounded-2xl w-fit mx-auto mb-4 group-hover:bg-primary/20 transition-colors duration-300 group-hover:scale-110 transform">
                    <div className="text-primary">
                      {feature.icon}
                    </div>
                  </div>
                  <h4 className="font-semibold mb-2 group-hover:text-primary transition-colors duration-300">
                    {feature.title}
                  </h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-16 bg-gradient-to-b from-background to-muted/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Enhanced Contact Form */}
          <div>
            <Card className="border-primary/10 shadow-xl bg-card" style={{ position: 'relative', background: 'hsl(var(--card))', zIndex: 1 }}>
              <CardHeader className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-2xl flex items-center justify-center">
                  <Send className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl gradient-text">Send us a Message</CardTitle>
                <CardDescription className="text-lg">
                  Fill out the form below and we'll get back to you as soon as possible.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form 
                  id="contact-form"
                  onSubmit={(e) => {
                    console.log('🔥 FORM SUBMIT TRIGGERED!', e);
                    handleSubmit(e);
                  }} 
                  className="space-y-6"
                  style={{ position: 'relative', zIndex: 1 }}
                >
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-2">
                      Full Name
                    </label>
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className="bg-background/50 backdrop-blur-sm border-primary/20 focus:border-primary/40"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-2">
                      Email Address
                    </label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your.email@example.com"
                      className="bg-background/50 backdrop-blur-sm border-primary/20 focus:border-primary/40"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium mb-2">
                      Subject
                    </label>
                    <Input
                      id="subject"
                      name="subject"
                      type="text"
                      required
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="What's this about?"
                      className="bg-background/50 backdrop-blur-sm border-primary/20 focus:border-primary/40"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium mb-2">
                      Message
                    </label>
                    <Textarea
                      id="message"
                      name="message"
                      required
                      rows={5}
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Tell us more about your inquiry..."
                      className="bg-background/50 backdrop-blur-sm border-primary/20 focus:border-primary/40"
                    />
                  </div>
                  
                  {/* Ultra-simple button that WILL work */}
                  <div className="relative z-10">
                    <button
                      type="submit"
                      disabled={submitting}
                      onClick={(e) => {
                        console.log('🔥 BUTTON CLICKED!', e);
                        e.preventDefault();
                        handleSubmit(e);
                      }}
                      style={{
                        width: '100%',
                        height: '44px',
                        backgroundColor: submitting ? '#666' : '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        fontSize: '14px',
                        fontWeight: '500',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s ease',
                        zIndex: 999,
                        position: 'relative'
                      }}
                      onMouseEnter={(e) => {
                        if (!submitting) {
                          e.currentTarget.style.backgroundColor = '#1d4ed8';
                          e.currentTarget.style.transform = 'scale(1.02)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!submitting) {
                          e.currentTarget.style.backgroundColor = '#2563eb';
                          e.currentTarget.style.transform = 'scale(1)';
                        }
                      }}
                    >
                      <Send size={16} />
                      {submitting ? "Sending..." : "Send Message"}
                    </button>
                  </div>

                  {submitSuccess && <div className="text-green-600 text-center mt-2">{submitSuccess}</div>}
                  {submitError && <div className="text-red-600 text-center mt-2">{submitError}</div>}
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Contact Information */}
          <div className="space-y-8">
            <div>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 mb-4">
                <Sparkles className="h-4 w-4 mr-2" />
                Contact Information
              </Badge>
              <h2 className="text-3xl font-bold mb-6 gradient-text">Let's Connect</h2>
              <p className="text-muted-foreground mb-8 text-lg leading-relaxed">
                We're here to help and answer any questions you might have. 
                We look forward to hearing from you.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {[
                {
                  icon: <Mail className="h-6 w-6 text-primary" />,
                  title: "Email Us",
                  content: "joinnexora@gmail.com",
                  description: "We'll respond within 24 hours",
                  color: "bg-primary/10"
                },
                {
                  icon: <Phone className="h-6 w-6 text-green-500" />,
                  title: "Call Us",
                  content: "+91 80965 86174",
                  description: "Mon-Fri, 9AM-6PM EST",
                  color: "bg-green-500/10"
                },
                {
                  icon: <MapPin className="h-6 w-6 text-blue-500" />,
                  title: "Visit Us",
                  content: "Hyderabad, India",
                  description: "Our headquarters",
                  color: "bg-blue-500/10"
                },
                {
                  icon: <Clock className="h-6 w-6 text-purple-500" />,
                  title: "Support Hours",
                  content: "24/7 Online Support",
                  description: "Always here to help",
                  color: "bg-purple-500/10"
                }
              ].map((info, index) => (
                <Card key={index} className="card-gradient border-primary/10 hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className={`p-3 ${info.color} rounded-2xl hover:scale-110 transition-transform duration-300`}>
                        {info.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1 hover:text-primary transition-colors duration-300">{info.title}</h3>
                        <p className="text-muted-foreground mb-1 font-medium">{info.content}</p>
                        <p className="text-sm text-muted-foreground">{info.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Enhanced FAQ Section */}
            <Card className="card-gradient border-primary/10 shadow-xl">
              <CardContent className="p-8">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center">
                    <MessageCircle className="h-6 w-6 text-amber-500" />
                  </div>
                  <h3 className="text-xl font-semibold gradient-text">Frequently Asked Questions</h3>
                </div>
                <p className="text-muted-foreground mb-6 leading-relaxed">
                  Check out our comprehensive FAQ section for quick answers to common questions about courses, pricing, and platform features.
                </p>
                <Button 
                  variant="outline" 
                  className="border-primary/20 hover:bg-primary/5 hover:border-primary/30 transition-all duration-300 hover:scale-105"
                  onClick={() => setShowFAQ(true)}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  View FAQ
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* FAQ Dialog */}
      <Dialog open={showFAQ} onOpenChange={setShowFAQ}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-background via-background to-primary/5 border-primary/20">
          <DialogHeader className="text-center pb-6">
            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-primary/20 to-accent/20 rounded-3xl flex items-center justify-center">
              <HelpCircle className="h-10 w-10 text-primary" />
            </div>
            <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Frequently Asked Questions
            </DialogTitle>
            <p className="text-muted-foreground text-lg mt-2">
              Everything you need to know about Join Nexora
            </p>
          </DialogHeader>
          
          <div className="space-y-4">
            {faqData.map((faq, index) => (
              <Card 
                key={index} 
                className="border-primary/10 hover:border-primary/30 transition-all duration-300 hover:shadow-lg"
              >
                <CardContent className="p-0">
                  <button
                    onClick={() => toggleFAQ(index)}
                    className="w-full p-6 text-left flex items-center justify-between hover:bg-primary/5 transition-colors duration-200"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="p-2 bg-primary/10 rounded-xl">
                        <div className="text-primary">
                          {faq.icon}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-left">{faq.question}</h3>
                        <Badge variant="outline" className="mt-2 bg-primary/5 text-primary border-primary/20">
                          {faq.category}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-primary">
                      {expandedFAQ === index ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </div>
                  </button>
                  
                  {expandedFAQ === index && (
                    <div className="px-6 pb-6 animate-in slide-in-from-top-2 duration-300">
                      <div className="border-t border-primary/10 pt-4">
                        <p className="text-muted-foreground leading-relaxed text-base">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center pt-6 border-t border-primary/10">
            <p className="text-muted-foreground mb-4">
              Still have questions? We're here to help!
            </p>
            <div className="flex justify-center space-x-4">
              <Button 
                variant="outline" 
                className="border-primary/20 hover:bg-primary/5"
                onClick={() => setShowFAQ(false)}
              >
                Close FAQ
              </Button>
              <Button 
                className="bg-primary hover:bg-primary/90"
                onClick={() => {
                  setShowFAQ(false);
                  // Scroll to contact form
                  document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Contact Us
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default ContactPage;
