
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Rahul Sharma",
    role: "Content Creator",
    image: "https://i.postimg.cc/Mp9SpFMF/db518b0d76170130a6db585150c50b77.png",
    rating: 5,
    text: "The Mobile Video Editing Course from Join Nexora completely changed my confidence. I had zero editing knowledge, but the trainers explained everything step by step. Now I can create professional Reels and YouTube videos on just my phone."
  },
  {
    name: "Priyaka",
    role: "Freelance Video Editor",
    image: "https://i.postimg.cc/wvm8FxWC/111111.png",
    rating: 5,
    text: "This course is so practical and easy to follow. The techniques I learned helped me start freelancing and I've already delivered 5 client projects within a month. The mobile editing tools and tricks taught here are exactly what today's creators need."
  },
  {
    name: "Arjun",
    role: "Student & Aspiring YouTuber",
    image: "https://i.postimg.cc/jj9Yznh6/3854a8e825bc816e7d7c2caa2c255460.png",
    rating: 5,
    text: "As a college student, I always wanted to learn video editing but thought it was too complicated. With Join Nexora's Mobile Video Editing Course, I was editing like a pro in just a few days. The real-world examples and assignments made the learning super engaging."
  }
];

export const TestimonialsSection = () => {
  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">What Our Students Say</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Don't just take our word for it - hear from our successful graduates
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="p-6">
              <CardContent className="p-0 space-y-4">
                <div className="flex space-x-1">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                
                <p className="text-muted-foreground italic">"{testimonial.text}"</p>
                
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarImage src={testimonial.image} alt={testimonial.name} />
                    <AvatarFallback>{testimonial.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-semibold">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
