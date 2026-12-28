"""Generate a neutral photography cyclorama with graduated light banks."""
import math
import struct
import os

def build(path="Saved/Softboxes4K.hdr"):
    # Diffusion banks use a feathered shoulder across their short dimension.
    # The negative space between banks separates white metal from clear coat.
    lights = [
        (.13, .73, .67, .095, (2.8, 2.82, 2.85)),
        (-1.40, .32, .083, .51, (2.24, 2.44, 2.72)),
        (-1.91, .32, .038, .48, (3.35, 3.56, 3.95)),
        (1.77, .35, .76, .049, (3.20, 3.04, 2.86)),
        (-2.85, .94, .72, .095, (4.86, 5.23, 5.68)),
        (2.78, .23, .074, .49, (2.05, 2.28, 2.60)),
        (1.19, 1.30, 1.02, .18, (2.12, 2.24, 2.43)),
        (-.50, .115, .38, .03, (1.09, 1.06, 1.02)),
        (.69, .33, .23, .51, (.49,.47,.46)),
    ]
    w, h = 4096, 2048
    # Cache azimuth lobes. A 4K panorama should not need 75M trig evaluations.
    banks=[]
    for az,el,width,height,energy in lights:
        falloff=[]
        for x in range(w):
            dx=abs((math.tau*x/w-az+math.pi)%math.tau-math.pi)/width
            if dx<2.4:
                falloff.append((x,dx**(12 if width>height else 6)))
        banks.append((falloff,el,height,energy,6 if width>height else 12))
    os.makedirs(os.path.dirname(path),exist_ok=True)
    with open(path, "wb") as f:
        f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2048 +X 4096\n")
        for y in range(h):
            b=math.pi*(.5-y/h)
            grey=.052+.126*max(0.,math.sin(b))+.065*math.exp(-((b-.03)/.095)**2)
            red,green,blue=[grey*.89]*w,[grey*.944]*w,[grey*1.04]*w
            for falloff,el,height,(r,g,bv),power in banks:
                dy=abs(b-el)/height
                if dy>2.4:
                    continue
                shoulder=1.+dy**power
                for x,dx in falloff:
                    weight=1./(shoulder+dx)
                    red[x]+=weight*r
                    green[x]+=weight*g
                    blue[x]+=weight*bv
            row=bytearray(4*w)
            for x,(r,g,bv) in enumerate(zip(red,green,blue)):
                exponent=math.frexp(max(r,g,bv))[1]
                scale=math.ldexp(256.,-exponent)
                row[4*x]=int(r*scale)
                row[4*x+1]=int(g*scale)
                row[4*x+2]=int(bv*scale)
                row[4*x+3]=128+exponent
            f.write(struct.pack(">BBH", 2, 2, w))
            for i in range(4):
                data = row[i::4]
                for j in range(0, w, 128):
                    f.write(bytes([128]) + data[j:j+128])

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    build()
