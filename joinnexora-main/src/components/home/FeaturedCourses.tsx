
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Clock, Users, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/lib/api";

interface Course {
  id: string;
  title: string;
  description: string;
  instructor: {
    name: string;
    avatar?: string;
    title?: string;
    bio?: string;
  };
  ratingAverage: number;
  enrollmentCount: number;
  totalDuration: number;
  price: number;
  originalPrice?: number;
  thumbnail: string;
  category: string;
  level: string;
}

export const FeaturedCourses = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFeaturedCourses = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch courses with limit 3, sorted by popularity (enrollment count)
        const response = await fetch(`${api.courses}?limit=3&sort=enrollmentCount&order=desc`);
        const data = await response.json();
        
        if (response.ok && data.success) {
          // Take only the first 3 courses
          setCourses(data.data.slice(0, 3));
        } else {
          setError('Failed to fetch courses');
        }
      } catch (err) {
        console.error('Error fetching featured courses:', err);
        setError('Failed to fetch courses');
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedCourses();
  }, []);

  // Show loading state
  if (loading) {
    return (
      <section className="py-24 bg-gradient-to-b from-background to-muted/30 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16 animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur-sm border border-primary/20 rounded-full px-6 py-3 mb-6">
              <Star className="h-5 w-5 text-primary" />
              <span className="text-primary font-medium">Featured Courses</span>
            </div>
            
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              <span className="bg-gradient-to-r from-foreground via-primary to-secondary bg-clip-text text-transparent">
                Most Popular
              </span>
              <span className="block">Learning Paths</span>
            </h2>
            
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Join thousands of students who have transformed their careers with our 
              <span className="text-primary font-medium"> expertly crafted courses</span>
            </p>
          </div>

          <div className="flex justify-center items-center py-16">
            <div className="flex items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-lg text-muted-foreground">Loading featured courses...</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Show error state
  if (error) {
    return (
      <section className="py-24 bg-gradient-to-b from-background to-muted/30 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16 animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur-sm border border-primary/20 rounded-full px-6 py-3 mb-6">
              <Star className="h-5 w-5 text-primary" />
              <span className="text-primary font-medium">Featured Courses</span>
            </div>
            
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              <span className="bg-gradient-to-r from-foreground via-primary to-secondary bg-clip-text text-transparent">
                Most Popular
              </span>
              <span className="block">Learning Paths</span>
            </h2>
            
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Join thousands of students who have transformed their careers with our 
              <span className="text-primary font-medium"> expertly crafted courses</span>
            </p>
          </div>

          <div className="text-center py-16">
            <p className="text-muted-foreground mb-6">{error}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="shadow-lg hover:shadow-xl transition-all duration-300"
            >
              Try Again
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // Don't show section if no courses
  if (courses.length === 0) {
    return null;
  }

  return (
    <section className="py-24 bg-gradient-to-b from-background to-muted/30 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-10 w-96 h-96 bg-secondary/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 animate-fade-in">
          <div className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur-sm border border-primary/20 rounded-full px-6 py-3 mb-6">
            <Star className="h-5 w-5 text-primary" />
            <span className="text-primary font-medium">Featured Courses</span>
          </div>
          
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            <span className="bg-gradient-to-r from-foreground via-primary to-secondary bg-clip-text text-transparent">
              Most Popular
            </span>
            <span className="block">Learning Paths</span>
          </h2>
          
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Join thousands of students who have transformed their careers with our 
            <span className="text-primary font-medium"> expertly crafted courses</span>
          </p>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {courses.map((course, index) => (
            <Card 
              key={course.id} 
              className="group overflow-hidden border-primary/10 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:scale-105 animate-fade-in"
              style={{ animationDelay: `${index * 200}ms` }}
            >
              {/* Course Image */}
              <div className="relative overflow-hidden">
                <img
                  src={course.thumbnail || 'https://source.unsplash.com/400x300/?ux,ui,design'}
                  alt={course.title}
                  className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Badges */}
                <Badge className="absolute top-4 left-4 bg-background/90 backdrop-blur-sm" variant="secondary">
                  {course.category}
                </Badge>
                
                {/* Discount Badge - Only show if there's an original price */}
                {course.originalPrice && course.originalPrice > course.price && (
                  <Badge className="absolute top-4 right-4 bg-green-500 text-white hover:bg-green-600">
                    {Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)}% OFF
                  </Badge>
                )}
              </div>

              <CardHeader className="pb-4">
                {/* Price and Rating */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl font-bold text-primary">₹{course.price}</span>
                    {course.originalPrice && course.originalPrice > course.price && (
                      <span className="text-sm text-muted-foreground line-through">₹{course.originalPrice}</span>
                    )}
                  </div>
                  <div className="flex items-center space-x-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-medium">{course.ratingAverage || 0}</span>
                  </div>
                </div>

                <CardTitle className="text-xl line-clamp-2 group-hover:text-primary transition-colors duration-300">
                  {course.title}
                </CardTitle>
                
                <CardDescription className="line-clamp-2 text-muted-foreground">
                  {course.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0">
                {/* Course Meta */}
                <div className="space-y-3 mb-6">
                  <div className="text-sm text-muted-foreground">
                    by <span className="font-medium text-foreground">{course.instructor?.name || 'Unknown Instructor'}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <Users className="h-4 w-4" />
                      <span>{(course.enrollmentCount || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{course.totalDuration ? `${course.totalDuration} min` : '-'}</span>
                    </div>
                  </div>
                </div>

                {/* CTA Button */}
                <Button 
                  asChild
                  className="w-full group/btn shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                  <Link to={`/course/${course.id}`}>
                    <span>View Course</span>
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Call to Action - Only show if we have courses */}
        {courses.length > 0 && (
          <div className="text-center animate-fade-in" style={{ animationDelay: '800ms' }}>
            <Button 
              asChild
              size="lg" 
              variant="outline" 
              className="group shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              <Link to="/courses">
                <span>View All Courses</span>
                <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};
