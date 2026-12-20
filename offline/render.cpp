#include <bits/stdc++.h>
using namespace std;
struct Vec {
 float x,y,z;
 Vec(float x=0,float y=0,float z=0):x(x),y(y),z(z){}
 Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
 Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
 Vec operator*(Vec b)const{return {x*b.x,y*b.y,z*b.z};}
 Vec operator*(float s)const{return {x*s,y*s,z*s};}
 float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
 float len()const{return sqrtf(dot(*this));}
 Vec unit()const{return *this*(1.f/max(.000001f,len()));}
 Vec cross(Vec b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
const Vec up(0,1,0),one(1,1,1);
Vec mix(Vec a,Vec b,float t){return a+(b-a)*t;}
float mix(float a,float b,float t){return a+(b-a)*t;}
float sat(float v){return min(1.f,max(0.f,v));}
float smooth(float a,float b,float v){float t=sat((v-a)/(b-a));return t*t*(3-2*t);}
thread_local unsigned seed=71992;
float u(){seed=seed*1664525u+1013904223u;return (seed>>8)/16777216.f;}
Vec sphere(){float x,y,z;do{x=u()*2-1;y=u()*2-1;z=u()*2-1;}while(x*x+y*y+z*z>1);return Vec(x,y,z).unit();}
struct Vertex{Vec p,n,c;float m,a,b;};
struct alignas(16) Ray{Vec o;float near;Vec d;float time;float far;unsigned mask,id,flags;};
struct alignas(16) Hit {Vec N;float u,v;unsigned primID,geomID,instID[64];};
struct alignas(16) RayHit {Ray ray;Hit hit;};
extern "C" {
void* rtcNewDevice(const char*); void* rtcNewScene(void*); void* rtcNewGeometry(void*,int);
void* rtcSetNewGeometryBuffer(void*,int,unsigned,int,size_t,size_t);
void rtcCommitGeometry(void*);unsigned rtcAttachGeometry(void*,void*);
void rtcReleaseGeometry(void*);void rtcCommitScene(void*);
void rtcIntersect1(void*,RayHit*,void*);void rtcOccluded1(void*,Ray*,void*);
int rtcGetDeviceError(void*);
size_t WebPEncodeRGB(const unsigned char*,int,int,int,float,unsigned char**);
}
vector<Vertex> vtx[2];
vector<vector<unsigned char>> tex;
void *dev,*scene,*vehicles=nullptr;
void load(int k,string name,string parked=""){
 ifstream f("/tmp/model-"+name,ios::binary|ios::ate);size_t n=f.tellg()/sizeof(Vertex);
 f.seekg(0);vtx[k].resize(n);f.read((char*)vtx[k].data(),n*sizeof(Vertex));
 if(!parked.empty()){
  ifstream other("/tmp/model-"+parked,ios::binary|ios::ate);
  size_t bytes=other.tellg();vtx[k].resize(n+bytes/sizeof(Vertex));
  other.seekg(0);other.read((char*)(vtx[k].data()+n),bytes);n=vtx[k].size();
 }
 auto g=rtcNewGeometry(dev,0);
 auto pts=(Vec*)rtcSetNewGeometryBuffer(g,1,0,0x9003,12,n);
 auto idx=(unsigned*)rtcSetNewGeometryBuffer(g,0,0,0x5003,12,n/3);
 if(!pts||!idx){cerr<<"geometry "<<rtcGetDeviceError(dev)<<endl;exit(1);}
 for(int i=0;i<n;i++)pts[i]=vtx[k][i].p,idx[i]=i;
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
}
bool shadow(Vec p,Vec d,float len){
 Ray ray{p,.0034f,d,0,len,0xffffffff,0,0};rtcOccluded1(scene,&ray,nullptr);if(vehicles&&ray.far>=0)rtcOccluded1(vehicles,&ray,nullptr);return ray.far<0;
}
float hash2(int a,int b){
 unsigned n=unsigned(a)*2221713035u+unsigned(b)*404560791u;
 n=(n^(n>>15))*1732650919u;n=(n^(n>>11))*1884934109u;
 return (n^(n>>16))/4294967296.f;
}
float noise(float x,float y){
 int a=floor(x),b=floor(y);float u=smooth(0,1,x-a),v=smooth(0,1,y-b);
 return mix(mix(hash2(a,b),hash2(a+1,b),u),mix(hash2(a,b+1),hash2(a+1,b+1),u),v);
}
float warp(float x,float y){
 return noise(x,y)*.56f+noise(x*2.35,y*2.35)*.26f+noise(x*5.2,y*5.2)*.12f+noise(x*10.6,y*10.6)*.06f;
}
float night=0;
Vec sun=Vec(-32,33,19).unit(),rim=Vec(7,8,-22).unit(),sunset=Vec(-.41,.039,-1).unit();
Vec sky(Vec d){
 float h=max(.0f,d.y),s=(d-sunset).len();
 Vec a=mix(Vec(1.21,.648,.42),Vec(.187,.538,.936),smooth(.0,.25,h));
 a=mix(a,mix(Vec(.49,.125,.18),Vec(.006,.011,.077),smooth(0,.22,h)),night);
 float x=d.x/(h+.125)*1.54,y=d.z/(h+.125)*4.35;
 float cloud=smooth(.52,.837,warp(x,y+2.5*warp(x*.58,y*.58)))*smooth(.012,.13,h);
 a=mix(a,mix(Vec(1.12,.91,.8),Vec(.095,.064,.172),night),cloud*.81);
 a=a+Vec(1,.659,.362)*expf(-7*s)*(1-night)+Vec(1,.91,.676)*(1-smooth(.015,.017,s))*3;
 return a;
}
int samples;
Vec trace(Vec o,Vec d,int depth=0){
 RayHit hit;
 float sea=d.y<0?-o.y/d.y:500;
 hit.ray=Ray{o,.006f,d,0,min(sea,250.f),0xffffffff,0,0};
 hit.hit.geomID=~0u;
 rtcIntersect1(scene,&hit,nullptr);
 if(vehicles){
  float prev=hit.ray.far;
  rtcIntersect1(vehicles,&hit,nullptr);
  if(hit.ray.far<prev)hit.hit.geomID=1;
 }
 float t=hit.ray.far;
 Vec p=o+d*t;
 if(hit.hit.geomID==~0u){
  if(sea>180||depth)return sky(d);
  float a=warp(p.x*.454,p.z*4.625),b=warp(p.x*1.98,p.z*10.225);
  Vec col=mix(Vec(.005,.126,.31),Vec(.031,.523,.602),sat(.66-(p.z-12)*.038+noise(p.x*.55,p.z*.55)*.32));
  col=mix(col,Vec(.003,.019,.066),night);
  Vec ray=Vec(d.x+(b-.5)*.064,-d.y+(a-.5)*.29+(b-.5)*.151,d.z).unit();
  Vec r=trace(p,ray,1);
  col=mix(col,r,.321+.441*powf(1-abs(d.y),2.6));
  col=col*(1+(a+b-1)*.39);
  col=col+Vec(1,.92,.72)*smooth(.671,.796,a*.59+b*.41)*(1.14f+pow(max(0.f,-d.x),.65f))*(1-night*.7f);
  return mix(col,mix(Vec(1,.764,.541),Vec(.091,.118,.275),night),smooth(42,112,sea));
 }
 auto h=hit.hit;
 Vertex *v=&vtx[h.geomID][3*h.primID];
 float u0=1-h.u-h.v;
 Vec N=(v[0].n*u0+v[1].n*h.u+v[2].n*h.v).unit();
 if(N.dot(d)>0)N=N*(-1.f);
 Vec C=v[0].c*u0+v[1].c*h.u+v[2].c*h.v;
 int m=v->m;
 Vec col;
 if(m>=10){
  int x=clamp(int(512*(v[0].a*u0+v[1].a*h.u+v[2].a*h.v)),0,511);
  int y=clamp(int(128*(1-v[0].b*u0-v[1].b*h.u-v[2].b*h.v)),0,127);
  auto q=&tex[m-10][(y*512+x)*4];
  Vec s(q[0]/255.f,q[1]/255.f,q[2]/255.f);col=s*s*1.1;
 }else if(m==3||m==4){col=C*(m==3?1.521:1.021+.615*night);}
 else {
  Vec start=p+N*.0048f;
  Vec light=(sun+sphere()*.035).unit();
  float nd=max(0.f,N.dot(light));
  float vis=nd>0&&!shadow(start,light,96)?1.f:0.f;
  int k=depth?1:samples<4?2:3;
  float ao=1;
  for(int j=0;j<k;j++){
   if(shadow(start,(N+sphere()).unit(),.15+u()*1.14))ao-=.59/k;
  }
  Vec ambient=mix(Vec(.356,.311,.322),Vec(.558,.621,.751),N.y*.5+.5);
  ambient=ambient*mix(one,Vec(.174,.236,.53),night);
  Vec direct=mix(Vec(1.077,.788,.472),Vec(.059,.127,.276),night)*nd*vis;
  float r=max(0.f,rim.dot(N));
  Vec bounce=Vec(.431,.32,.164)*r*(1-night*.42);
  col=C*((ambient+bounce)*ao+direct);
  float power=m==1?48:m==2?32:16,scale=m==1?.33:m==2?.31:.019;
  col=col+(direct*powf(max(0.f,(light-d).unit().dot(N)),power)+bounce*powf(max(0.f,(rim-d).unit().dot(N)),power))*scale*3;
  if(m==2||m==1){
   float fres=powf(1+N.dot(d),3.6);
   Vec refl=d-N*(2*N.dot(d));
   float weight=m==2?.084:.031;
   if(depth==0&&m==2)col=mix(col,trace(start,refl,1),.115+.286*fres);
   else col=mix(col,sky(refl),weight+fres*.218);
  }
 }
 if(depth==0)col=mix(col,mix(Vec(1.07,.649,.433),Vec(.087,.113,.242),night),smooth(27,118,t));
 return col;
}
#ifndef CIRCUIT
int main(int argc,char**argv){
 int view=atoi(argv[1]),w=atoi(argv[2]),h=atoi(argv[3]);samples=atoi(argv[4]);night=atoi(argv[5]);string path=argv[6];
 dev=rtcNewDevice("threads=8");scene=rtcNewScene(dev);
 load(0,"city");load(1,"train"+to_string(view));rtcCommitScene(scene);
 int n;ifstream("/tmp/model-texcount")>>n;
 tex.resize(n);for(int j=0;j<n;j++){tex[j].resize(512*128*4);ifstream("/tmp/model-tex"+to_string(j),ios::binary).read((char*)tex[j].data(),tex[j].size());}
 Vec center;float az,el,dist,fov,shift;
 ifstream in(getenv("VIEWFILE")?getenv("VIEWFILE"):"/tmp/model-cam");
 for(int i=0;i<=view;i++)in>>center.x>>center.y>>center.z>>az>>el>>dist>>fov>>shift;
 Vec back(sinf(az)*cosf(el),sinf(el),cosf(az)*cosf(el)),right=up.cross(back).unit(),top=back.cross(right),o=center+back*dist;
 float kh=tanf(fov*3.14159265/360.f);
 vector<unsigned char> img(w*h*3);
 int root=sqrt(samples);
 #pragma omp parallel for schedule(dynamic,3) num_threads(8)
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
  seed=x*2557793311u+y*67100533u;
  Vec sum;
  for(int s=0;s<samples;s++){
   float dx=(s%root+.2+u()*.6)/root,dy=(s/root+.2+u()*.6)/root;
   Vec d=(right*((2*(x+dx)/w-1+shift)*w/h*kh)+top*((1-2*(y+dy)/h)*kh)-back).unit();
   sum=sum+trace(o,d);
  }
  Vec rgb=sum*(1.f/samples);
  auto comp=[](float v){if(v>.81)v=.81+.19*(1-expf(-5.26*(v-.81)));return (unsigned char)roundf(255*powf(sat(v),.45454f));};
  int a=(y*w+x)*3;
  img[a]=comp(rgb.x);img[a+1]=comp(rgb.y);img[a+2]=comp(rgb.z);
 }
 unsigned char *data;size_t l=WebPEncodeRGB(img.data(),w,h,3*w,91,&data);
 ofstream(path,ios::binary).write((char*)data,l);
}

#endif
