package com.erykilish.android;
import java.nio.file.*;
public class PatchSmoke {
    public static void main(String[] a) throws Exception {
        Path dir=Path.of(a[1]);
        String source=Files.readString(Path.of(a[0]));
        SitePatch patch=new SitePatch(Files.readString(dir.resolve("ery-fx.js")),Files.readString(dir.resolve("v184-3d-lite.js")),Files.readString(dir.resolve("login186.js")),Files.readString(dir.resolve("desafios-v170.js")),Files.readString(dir.resolve("sessoes-v178.js")));
        String result=patch.patch(source);
        if(!result.contains("const V170=")||!result.contains("const V178Sessions="))throw new IllegalStateException("Campanha não integrada");
        if(!result.contains("function lgLinkEmail(")&&!result.contains("const LG186URL="))throw new IllegalStateException("Login V186 não integrado");
        if(!result.contains("Erykilish native FX bridge v1"))throw new IllegalStateException("OpenGL não integrado");
        String rail=Files.readString(Path.of(a[3]));
        String fixed=SitePatch.patchRail(rail);
        if(fixed.contains("mzAct(k,t)"))throw new IllegalStateException("Menu Campanha ainda chama função privada");
        if(!fixed.contains("by[k].click()"))throw new IllegalStateException("Menu sem encaminhamento");
        Files.writeString(Path.of(a[3]+".fixed.js"),fixed);
        Files.writeString(Path.of(a[2]),result);
        System.out.println("Integrações presentes no script; validando sintaxe no Node.");
    }
}
