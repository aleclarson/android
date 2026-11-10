package com.tns.tests;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

public class MediaTestHelper {
    public static String copyAssetToFiles(String assetPath) throws IOException {
        android.content.Context context = com.tns.NativeScriptApplication.getInstance();
        File outFile = new File(context.getFilesDir(), new File(assetPath).getName());
        try (InputStream in = context.getAssets().open(assetPath);
             FileOutputStream out = new FileOutputStream(outFile)) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
        }
        return outFile.getAbsolutePath();
    }
}
