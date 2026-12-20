// Fixed-camera render for browsers without WebGL2. Cache the static scene and
// depth, rebuilding just the moving cars, door leaves and passenger instances.
#define CIRCUIT
#include "render.cpp"
extern "C" {
void rtcReleaseScene(void*);
void rtcSetSceneBuildQuality(void*,int);
void rtcSetGeometryBuildQuality(void*,int);
}
struct Pose {Vec p;float c,s;Vec rotate(Vec v)const{return {v.x*c+v.z*s,v.y,v.z*c-v.x*s};}};
struct Transform{
 Vec x,y,z,p;
 Vec apply(Vec a)const{return x*a.x+y*a.y+z*a.z;}
};
struct Texel {unsigned char r,g,b;};
template<class T> vector<T> readFile(string key){
 ifstream f("/tmp/model-"+key,ios::binary|ios::ate);
 if(!f)throw runtime_error(key);
 vector<T> data(f.tellg()/sizeof(T));f.seekg(0);f.read((char*)data.data(),data.size()*sizeof(T));return data;
}
Texel convert(Vec sum){
 auto comp=[](float v){if(v>.81)v=.81+.19*(1-expf(-5.26*(v-.81)));return (unsigned char)roundf(255*powf(sat(v),.45454f));};
 return {comp(sum.x),comp(sum.y),comp(sum.z)};
}
int main(int argc,char** argv){
 if(argc<4)return 2;
 const int w=atoi(argv[1]),h=atoi(argv[2]),stride=argc>4?atoi(argv[4]):1;
 const int view=argc>5?atoi(argv[5]):0;
 const string key=to_string(view);
 night=atoi(argv[3]);samples=4;
 dev=rtcNewDevice("threads=8");scene=rtcNewScene(dev);
 load(0,"city",view?"body"+key:"");rtcCommitScene(scene);
 int n;ifstream("/tmp/model-texcount")>>n;
 for(int j=0;j<n;j++)tex.push_back(readFile<unsigned char>("tex"+to_string(j)));
 vector<Vertex> cars[7];
 for(int j=0;j<7;j++)cars[j]=readFile<Vertex>("car"+to_string(j));
 const auto motion=readFile<Pose>("motion");
 int np;ifstream("/tmp/model-parts")>>np;
 vector<vector<Vertex>> parts(np);
 for(int j=0;j<np;j++)parts[j]=readFile<Vertex>("part"+to_string(j));
 const auto matrices=readFile<Transform>("mat"+key);
 const auto counts=readFile<unsigned>("num"+key);
 const int frames=counts.size()/np;
 vector<size_t> first={0};
 for(auto count:counts)first.push_back(first.back()+count);
 Vec ctr;float az,el,dist,fov,shift;
 ifstream cam(w<h?"/tmp/model-phone":"/tmp/model-cam");
 for(int i=0;i<=view;i++)cam>>ctr.x>>ctr.y>>ctr.z>>az>>el>>dist>>fov>>shift;
 const Vec back(sinf(az)*cosf(el),sinf(el),cosf(az)*cosf(el)),right=up.cross(back).unit(),top=back.cross(right),o=ctr+back*dist;
 float f=h/(2*tanf(fov*3.14159265/360.f));
 const float center=w*.5f*(1.f-shift);
 auto dir=[&](float x,float y){return (right*(x-center)+top*(h*.5f-y)-back*f).unit();};
 vector<Texel> base(w*h),frame;
 vector<float> depth(w*h);
 #pragma omp parallel for schedule(dynamic,4) num_threads(8)
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
  int i=y*w+x;
  seed=x*2557793311u+y*67100533u;
  Vec sum;
  for(int s=0;s<4;s++)sum=sum+trace(o,dir(x+(s%2+.2+u()*.6)*.5,y+(s/2+.2+u()*.6)*.5));
  base[i]=convert(sum*.25f);
  RayHit hit;hit.ray=Ray{o,.006f,dir(x+.5,y+.5),0,240.f,0xffffffff,0,0};hit.hit.geomID=~0u;
  rtcIntersect1(scene,&hit,nullptr);depth[i]=hit.ray.far;
 }
 const int tile=12,columns=(w+tile-1)/tile,rows=(h+tile-1)/tile;
 vector<char> mask(columns*rows);
 for(int fr=0;fr<frames;fr+=stride){
  frame=base;fill(mask.begin(),mask.end(),0);
  vtx[1].clear();
  if(!view)for(int k=0;k<14;k++){
   const Pose& pose=motion[fr*14+k];
   const int model=k<8?k%4:4+(k-8)%3;
   float s=k<8?1.f:.71f;
   float ax=w,ay=h,bx=0,by=0;
   for(int a:{-1,1})for(int b:{-1,1})for(int c:{0,1}){
    auto d=pose.p+pose.rotate(Vec(a*.93,c*2.26,b*2.42)*s)-o;
    float z=-d.dot(back);
    if(z<.1)continue;
    float x=center+f*d.dot(right)/z,y=h*.5f-f*d.dot(top)/z;
    ax=min(ax,x);bx=max(bx,x);ay=min(ay,y);by=max(by,y);
   }
   if(ax>=w||ay>=h||bx<=0||by<=0)continue;
   for(int y=max(0,int(ay)/tile);y<=min(rows-1,int(by)/tile);y++)
    for(int x=max(0,int(ax)/tile);x<=min(columns-1,int(bx)/tile);x++)mask[y*columns+x]=1;
   for(Vertex v:cars[model]){
    v.p=pose.p+pose.rotate(v.p);v.n=pose.rotate(v.n);vtx[1].push_back(v);
   }
  }
  for(int j=0;j<np;j++){
   int idx=fr*np+j;
   for(size_t k=first[idx];k<first[idx+1];k++){
    const auto& m=matrices[k];
    Vec a=m.p-o;
    const float z=-a.dot(back),r=m.x.len()*(j<2?1.7f:.49f);
    if(z<=.1)continue;
    const float x=center+f*a.dot(right)/z,y=h*.5f-f*a.dot(top)/z;
    float extent=1+f*r*1.6f/max(z-r,.1f);
    if(x+extent<0||x-extent>=w||y+extent<0||y-extent>=h)continue;
    for(int row=max(0,int(y-extent)/tile);row<=min(rows-1,int(y+extent)/tile);row++)
     for(int col=max(0,int(x-extent)/tile);col<=min(columns-1,int(x+extent)/tile);col++)mask[row*columns+col]=1;
    for(Vertex v:parts[j]){
     v.p=m.p+m.apply(v.p);v.n=m.apply(v.n);vtx[1].push_back(v);
    }
   }
  }
  if(!vtx[1].empty()){
   vehicles=rtcNewScene(dev);rtcSetSceneBuildQuality(vehicles,0);
   auto g=rtcNewGeometry(dev,0);rtcSetGeometryBuildQuality(g,0);
   auto count=vtx[1].size();
   auto pts=(Vec*)rtcSetNewGeometryBuffer(g,1,0,0x9003,12,count);
   auto idx=(unsigned*)rtcSetNewGeometryBuffer(g,0,0,0x5003,12,count/3);
   for(int i=0;i<count;i++){pts[i]=vtx[1][i].p;idx[i]=i;}
   rtcCommitGeometry(g);rtcAttachGeometry(vehicles,g);rtcReleaseGeometry(g);rtcCommitScene(vehicles);
   #pragma omp parallel for schedule(dynamic,3) num_threads(8)
   for(int j=0;j<columns*rows;j++){
    if(!mask[j])continue;
    const int xx=(j%columns)*tile,yy=(j/columns)*tile;
    for(int y=yy;y<min(h,yy+tile);y++)for(int x=xx;x<min(w,xx+tile);x++){
     const int i=y*w+x;
     Ray q{o,.006f,dir(x+.5f,y+.5f),0,depth[i]+.06f,0xffffffff,0,0};
     rtcOccluded1(vehicles,&q,nullptr);
     if(q.far>=0)continue;
     seed=x*2557793311u+y*67100533u;
     Vec sum;
     for(int s=0;s<4;s++){
      float dx=(s%2+.2+u()*.6)*.5,dy=(s/2+.2+u()*.6)*.5;
      sum=sum+trace(o,dir(x+dx,y+dy));
     }
     frame[i]=convert(sum*.25f);
    }
   }
   rtcReleaseScene(vehicles);vehicles=nullptr;
  }
  if(fr%96==0)cerr<<"Frame "<<fr<<" of "<<frames<<endl;
  if(fwrite(frame.data(),sizeof(Texel),frame.size(),stdout)!=frame.size())return 1;
 }
}
