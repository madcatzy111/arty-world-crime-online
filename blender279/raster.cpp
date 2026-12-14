#include <algorithm>
#include <cmath>
#include <cstdint>
using namespace std;
extern "C" void draw(uint16_t *depth, float *v,int *tri,int count){
for(int i=0;i<count;i++,tri+=4){
 float x[3],y[3],z[3];
 for(int j=0;j<3;j++){auto p=v+tri[j]*3;z[j]=p[2];x[j]=p[0]-.064f*z[j]+8192;y[j]=p[1]+1.205f*z[j]+8192;}
 if(max({z[0],z[1],z[2]})<.3)continue;
 float ax=x[1]-x[0],ay=y[1]-y[0],bx=x[2]-x[0],by=y[2]-y[0],det=ax*by-ay*bx;
 if(abs(det)<1e-8)continue;
 for(int b=max(0,(int)min({y[0],y[1],y[2]}));b<=min(16383,(int)max({y[0],y[1],y[2]}));b++)
 for(int a=max(0,(int)min({x[0],x[1],x[2]}));a<=min(16383,(int)max({x[0],x[1],x[2]}));a++){
 float u=((a+.5f-x[0])*by-(b+.5f-y[0])*bx)/det,w=((b+.5f-y[0])*ax-(a+.5f-x[0])*ay)/det;
 if(u>=0&&w>=0&&u+w<=1){
 auto &d=depth[b*16384+a];d=max(d,(uint16_t)min(65535.f,max(0.f,128*(z[0]+u*(z[1]-z[0])+w*(z[2]-z[0])))));
 }
}
}
}
