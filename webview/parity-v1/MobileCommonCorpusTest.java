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
final class MobileCommonCorpusTest {
    @Test void executeAll32() throws Exception {
        Path root = Path.of("tests/fixtures/mobile-common-carrier");
        int index = 0;
        for(int a=1;a<=8;a++) for(int b=1;b<=4;b++){
            Path entry = root.resolve(String.format("case-%02d.atto",++index));
            String source="pub fnc main(): int { return ("+a+" * "+b+") + 9007199254740992 - 9007199254740992; }\n";
            assertEquals(source,Files.readString(entry,StandardCharsets.UTF_8));
            var out=new ByteArrayOutputStream();
            var err=new ByteArrayOutputStream();
            var result=LinkedProgramRunner.runWithExitStatus(entry,
                IsolatePolicy.developer(),ExecutionProfile.serverJit(),out,err);
            assertNotNull(result.build());
            assertEquals(a*b,result.exitStatus(),entry+" "+err);
            assertEquals("",out.toString(StandardCharsets.UTF_8));
            System.out.println("MOBILE_JAVA_COMMON_CASE "+index+" "+(a*b));
        }
        assertEquals(32,index);
    }
}
