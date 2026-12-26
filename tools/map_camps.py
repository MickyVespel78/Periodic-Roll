# Bandit camps. Run inside tools/mapgen.py's namespace (C is the mesh builder).
for j,(cx,cy) in enumerate(CAMPS):
    z=Z(cx,cy); face=math.atan2(-cy,-cx)
    campfire(C,cx,cy,z,1.0)
    for i,da in enumerate((math.pi, math.pi+1.3, math.pi-1.3)):
        a=face+da; x,y=cx+math.cos(a)*9, cy+math.sin(a)*9; tent(C,x,y,Z(x,y),1.1 if i else 1.45, '#5a2a2e' if i else '#7a2f2f', a-math.pi/2)
    # spiked palisade with an opening toward the road
    for i in range(96):
        a=i*TAU/96
        if abs((a-face+math.pi)%TAU-math.pi)<0.5: continue
        x,y=cx+math.cos(a)*15, cy+math.sin(a)*15; h=r.uniform(2.6,3.6); zz=Z(x,y)
        C.add('vc', cyl(5,.4,.36), '#5e4129', (x,y,zz-.4), (1,1,h)); C.add('vc', cyl(5,.36,0), '#7a5a3a', (x,y,zz-.4+h), (1,1,.9))
    for s in (-1,1):
        a=face+s*0.55; x,y=cx+math.cos(a)*15.5, cy+math.sin(a)*15.5; banner(C,x,y,Z(x,y),'#8f1f24',7.5,face+math.pi/2)
        C.add('em2', ico(1), '#ff8a2a', (x,y,Z(x,y)+5.2), .4, jit=0)
    for i in range(7):
        a=face+math.pi/2+r.uniform(-.5,.5)+(math.pi if i%2 else 0); d=r.uniform(6,11); x,y=cx+math.cos(a)*d, cy+math.sin(a)*d
        (crate if i%3 else barrel)(C,x,y,Z(x,y),r.uniform(.8,1.1))
    # loot chest
    a=face+math.pi; x,y=cx+math.cos(a)*5, cy+math.sin(a)*5; zz=Z(x,y)
    C.add('vc', box(), '#7a4a24', (x,y,zz), (2.0,1.3,1.0), rz=face+math.pi/2); C.add('metal', box(), '#e8b83a', (x,y,zz+1.0), (2.1,1.4,.35), rz=face+math.pi/2)
