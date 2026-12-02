package com.erykilish.android;

import android.content.Context;
import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES20;
import android.view.TextureView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

final class NativeFxView extends TextureView implements TextureView.SurfaceTextureListener {
    interface Listener { void ready(boolean ok); void fps(int value); }
    static final class Frame {
        final float[] clip;
        final float[][] effects;
        final long at = System.nanoTime();
        Frame(JSONObject obj) throws Exception {
            JSONArray c = obj.getJSONArray("clip"), a = obj.getJSONArray("effects");
            clip = new float[4];
            for(int i=0;i<4;i++) clip[i]=bounded(c.getDouble(i),0,1);
            effects = new float[Math.min(6,a.length())][5];
            for(int i=0;i<effects.length;i++){
                JSONObject x=a.getJSONObject(i);
                effects[i][0]=bounded(x.getDouble("x"),-2,3);
                effects[i][1]=bounded(x.getDouble("y"),-2,3);
                effects[i][2]=bounded(x.getDouble("rx"),.0001,2);
                effects[i][3]=bounded(x.getDouble("ry"),.0001,2);
                effects[i][4]=bounded(x.getDouble("t"),0,5.3);
            }
        }
        static float bounded(double n,double min,double max) throws Exception {
            if(!Double.isFinite(n)||n<min||n>max) throw new Exception("Invalid frame");
            return (float)n;
        }
    }
    private final Listener listener;
    private volatile Loop loop;
    private volatile boolean ready;
    NativeFxView(Context c,Listener l) {
        super(c);listener=l;setOpaque(false);setClickable(false);setFocusable(false);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        setSurfaceTextureListener(this);
    }
    boolean ready(){return ready;}
    void submit(Frame f){Loop l=loop;if(l!=null)l.submit(f);}
    void clear(){submit(null);}
    @Override public void onSurfaceTextureAvailable(SurfaceTexture s,int w,int h){
        Loop l=new Loop(s,w,h);loop=l;l.start();
    }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s,int w,int h){
        Loop l=loop;if(l!=null){l.w=w;l.h=h;l.wake();}
    }
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s){
        Loop l=loop;loop=null;ready=false;listener.ready(false);
        if(l!=null){l.stopLoop();return false;}return true;
    }
    @Override public void onSurfaceTextureUpdated(SurfaceTexture s){}
    private static final String VERT =
        "attribute vec2 a; uniform vec4 box; varying vec2 p; void main(){p=a*1.7;vec2 q=box.xy+p*box.zw;gl_Position=vec4(q.x*2.0-1.0,1.0-q.y*2.0,0.0,1.0);}";
    private static final String FRAG =
        "precision mediump float; varying vec2 p; uniform float t; "+
        "float band(float v,float w){return 1.0-smoothstep(w,w+0.014,abs(v));} "+
        "void main(){float r=length(p);float a=atan(p.y,p.x);float gap=0.62*(1.0-smoothstep(4.2,4.9,t));"+
        "float d=abs(atan(sin(a+0.62),cos(a+0.62)));float open=smoothstep(gap,gap+0.035,d);"+
        "float fade=smoothstep(0.05,0.5,t)*(1.0-smoothstep(4.4,5.0,t));"+
        "float ring=(band(r-1.0,0.014)+0.45*band(r-0.9,0.009))*open;"+
        "float tick=pow(max(0.0,cos(a*60.0)),18.0)*step(1.05,r)*step(r,1.12);"+
        "float major=pow(max(0.0,cos(a*12.0)),24.0)*step(1.05,r)*step(r,1.20);"+
        "float u=clamp((t-.05),0.0,1.0);float hand=-1.02-pow(1.0-u,3.0)*9.42478;"+
        "float s=sin(hand),c=cos(hand);vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);"+
        "float needle=band(q.y,0.016)*step(-.2,q.x)*step(q.x,1.0)*(1.0-smoothstep(4.4,4.9,t));"+
        "float trail=0.0;float span=0.74*(1.0-u)*(1.0-u);for(int i=1;i<=3;i++){float k=float(i);float h=hand-span*k/3.0;vec2 q2=vec2(cos(h)*p.x+sin(h)*p.y,-sin(h)*p.x+cos(h)*p.y);trail+=band(q2.y,0.012)*step(0.13,q2.x)*step(q2.x,.96)*span*(1.0-k/4.0)*.35;}"+
        "float shards=(1.0-open)*band(r-1.04-0.055*sin(floor(t*9.0)+a*11.0),0.012)*step(.80,cos(a*31.0+floor(t*9.0)));"+
        "float flash=band(r-(1.0+0.5*clamp((t-1.05)/.5,0.0,1.0)),0.009)*step(1.05,t)*(1.0-smoothstep(1.05,1.55,t));"+
        "float breathe=0.90+0.10*sin(t*5.0);float pool=0.17*exp(-3.2*r*r);float glow=0.28*exp(-18.0*abs(r-1.0))*open*breathe;"+
        "float white=clamp((tick+major)*open+needle+flash+band(r,0.035),0.0,1.0);"+
        "float alpha=clamp((ring*0.83+pool+glow+white*0.8+trail+shards*.22)*fade,0.0,1.0);"+
        "vec3 color=mix(vec3(0.247,0.757,0.69),vec3(.84,1.0,.97),white);gl_FragColor=vec4(color*alpha,alpha);}";
    private final class Loop extends Thread {
        final SurfaceTexture texture;volatile int w,h;volatile boolean stop;
        private Frame frame;private boolean dirty=true;
        EGLDisplay display=EGL14.EGL_NO_DISPLAY;EGLContext context=EGL14.EGL_NO_CONTEXT;EGLSurface surface=EGL14.EGL_NO_SURFACE;
        int program,attr,box,time;
        final FloatBuffer vertices=ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer();
        Loop(SurfaceTexture s,int width,int height){super("Erykilish-OpenGL");texture=s;w=width;h=height;vertices.put(new float[]{-1,-1,1,-1,-1,1,1,1}).position(0);}
        synchronized void submit(Frame f){frame=f;dirty=true;notifyAll();}
        synchronized void wake(){dirty=true;notifyAll();}
        synchronized void stopLoop(){stop=true;notifyAll();}
        int shader(int type,String source){
            int id=GLES20.glCreateShader(type);GLES20.glShaderSource(id,source);GLES20.glCompileShader(id);int[] ok=new int[1];GLES20.glGetShaderiv(id,GLES20.GL_COMPILE_STATUS,ok,0);
            if(ok[0]==0)throw new IllegalStateException(GLES20.glGetShaderInfoLog(id));return id;
        }
        void init(){
            display=EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
            int[] version=new int[2];if(!EGL14.eglInitialize(display,version,0,version,1))throw new IllegalStateException("EGL init");
            int[] attrs={EGL14.EGL_RED_SIZE,8,EGL14.EGL_GREEN_SIZE,8,EGL14.EGL_BLUE_SIZE,8,EGL14.EGL_ALPHA_SIZE,8,EGL14.EGL_RENDERABLE_TYPE,4,EGL14.EGL_SURFACE_TYPE,EGL14.EGL_WINDOW_BIT,EGL14.EGL_NONE};
            EGLConfig[] configs=new EGLConfig[1];int[] n=new int[1];if(!EGL14.eglChooseConfig(display,attrs,0,configs,0,1,n,0)||n[0]==0)throw new IllegalStateException("No RGBA config");
            context=EGL14.eglCreateContext(display,configs[0],EGL14.EGL_NO_CONTEXT,new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION,2,EGL14.EGL_NONE},0);
            surface=EGL14.eglCreateWindowSurface(display,configs[0],texture,new int[]{EGL14.EGL_NONE},0);
            if(!EGL14.eglMakeCurrent(display,surface,surface,context))throw new IllegalStateException("EGL surface");
            EGL14.eglSwapInterval(display,1);
            int v=shader(GLES20.GL_VERTEX_SHADER,VERT),f=shader(GLES20.GL_FRAGMENT_SHADER,FRAG);
            program=GLES20.glCreateProgram();GLES20.glAttachShader(program,v);GLES20.glAttachShader(program,f);GLES20.glLinkProgram(program);int[] ok=new int[1];GLES20.glGetProgramiv(program,GLES20.GL_LINK_STATUS,ok,0);GLES20.glDeleteShader(v);GLES20.glDeleteShader(f);
            if(ok[0]==0)throw new IllegalStateException(GLES20.glGetProgramInfoLog(program));
            attr=GLES20.glGetAttribLocation(program,"a");box=GLES20.glGetUniformLocation(program,"box");time=GLES20.glGetUniformLocation(program,"t");
        }
        void draw(Frame f){
            int W=w,H=h;GLES20.glViewport(0,0,W,H);GLES20.glDisable(GLES20.GL_SCISSOR_TEST);GLES20.glClearColor(0,0,0,0);GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT);
            if(f!=null&&W>0&&H>0){
                int l=(int)(f.clip[0]*W),top=(int)(f.clip[1]*H),r=(int)(f.clip[2]*W),bottom=(int)(f.clip[3]*H);
                GLES20.glEnable(GLES20.GL_SCISSOR_TEST);GLES20.glScissor(l,H-bottom,Math.max(0,r-l),Math.max(0,bottom-top));
                GLES20.glEnable(GLES20.GL_BLEND);GLES20.glBlendFunc(GLES20.GL_ONE,GLES20.GL_ONE_MINUS_SRC_ALPHA);GLES20.glUseProgram(program);
                GLES20.glEnableVertexAttribArray(attr);vertices.position(0);GLES20.glVertexAttribPointer(attr,2,GLES20.GL_FLOAT,false,0,vertices);
                float dt=Math.min(.1f,(System.nanoTime()-f.at)*1e-9f);
                for(float[] e:f.effects){GLES20.glUniform4f(box,e[0],e[1],e[2],e[3]);GLES20.glUniform1f(time,e[4]+dt);GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP,0,4);}
                GLES20.glDisableVertexAttribArray(attr);
            }
            if(!EGL14.eglSwapBuffers(display,surface))throw new IllegalStateException("Swap failed");
        }
        @Override public void run(){
            try{
                init();draw(null);
                post(()->{if(loop==this){ready=true;listener.ready(true);}});
                int count=0;long since=System.nanoTime();
                while(!stop){
                    Frame f;
                    synchronized(this){
                        while(!dirty&&frame==null&&!stop)wait();
                        if(stop)break;
                        if(frame!=null&&System.nanoTime()-frame.at>300_000_000L)frame=null;
                        f=frame;dirty=false;
                    }
                    draw(f);
                    if(f!=null){count++;long now=System.nanoTime();if(now-since>=1_000_000_000L){int fps=(int)Math.round(count*1e9/(now-since));post(()->listener.fps(fps));count=0;since=now;}Thread.sleep(4);}
                    else {count=0;since=System.nanoTime();}
                }
            }catch(Exception e){android.util.Log.e("EryFX","Native renderer unavailable",e);}
            finally{
                if(program!=0)GLES20.glDeleteProgram(program);
                if(display!=EGL14.EGL_NO_DISPLAY){EGL14.eglMakeCurrent(display,EGL14.EGL_NO_SURFACE,EGL14.EGL_NO_SURFACE,EGL14.EGL_NO_CONTEXT);if(surface!=EGL14.EGL_NO_SURFACE)EGL14.eglDestroySurface(display,surface);if(context!=EGL14.EGL_NO_CONTEXT)EGL14.eglDestroyContext(display,context);EGL14.eglTerminate(display);}
                post(()->{if(loop==this){ready=false;listener.ready(false);}});
                // Release only if the TextureView delegated destruction to us.
                if(stop)texture.release();
            }
        }
    }
}
