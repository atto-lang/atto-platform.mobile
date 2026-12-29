package dev.oreslang;
import dev.oreslang.runtime.LinkedProgramRunner;
import dev.oreslang.runtime.ExecutionProfile;
import dev.oreslang.runtime.IsolatePolicy;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;
import java.nio.file.Files;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
final class MobileCounterCorpusTest {
    private static String literal(int n){return n<0?"(0 - "+(-n)+")":Integer.toString(n);}
    @Test void executeAll48() throws Exception {
        Path root=Path.of("tests/fixtures/mobile-counter-carrier");
        String pub=Files.readString(root.resolve("counter-step.atto"),StandardCharsets.UTF_8);
        assertTrue(pub.startsWith("pub fnc counter_step("));
        int index=0;
        for(String visibility:new String[]{"private","public"})
        for(int count:new int[]{-1,0,1,99,100,101})
        for(int command:new int[]{-1,0,1,2}){
            int expected=count<0||count>100?-1:command==1?0:command==0?Math.min(count+1,100):-1;
            Path entry=root.resolve(String.format("case-%02d.atto",++index));
            String core=visibility.equals("private")?pub.substring(4):pub;
            String source=core+"pub fnc main(): int { if counter_step("+literal(count)+", "+literal(command)+") eq "+literal(expected)+" then return 42; else return 1; fi }\n";
            assertEquals(source,Files.readString(entry,StandardCharsets.UTF_8));
            var out=new ByteArrayOutputStream();
            var err=new ByteArrayOutputStream();
            var result=LinkedProgramRunner.runWithExitStatus(entry,IsolatePolicy.developer(),ExecutionProfile.serverJit(),out,err);
            assertNotNull(result.build());
            assertEquals(42,result.exitStatus(),entry+" "+err);
            assertEquals("",out.toString(StandardCharsets.UTF_8));
            System.out.println("MOBILE_JAVA_COUNTER_CASE "+index+" "+visibility);
        }
        assertEquals(48,index);
    }
}
