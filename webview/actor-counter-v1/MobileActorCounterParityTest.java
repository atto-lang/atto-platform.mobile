package dev.oreslang;
import org.graalvm.polyglot.Context;
import org.graalvm.polyglot.Source;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
@Timeout(60)
final class MobileActorCounterParityTest {
 @Test void actualSourceActorCounter() throws Exception {
  String source=Files.readString(Path.of("tests/fixtures/mobile-actor-counter.atto"));
  String actor=source.substring(0,source.indexOf("pub fnc main()"));
  String anchor="receive(ActorMail<int> mail): void {";
  assertTrue(actor.contains(anchor));
  // Only add explicit termination for the Java async lifecycle driver.
  actor=actor.replace(anchor,anchor+"\n        if mail.value eq 9 then self.end(); return; fi\n");
  StringBuilder main=new StringBuilder("pub async routine main(): void {\n");
  List<String> expected=new ArrayList<>();
  for(int a=0;a<2;a++){
   String name="a"+a;
   main.append("val "+name+" = spawn Counter();\nawait "+name+".get_ready();\n");
   int count=0;
   for(int i=0;i<112;i++){
    int cmd=i<105?(a==0?0:(i%3==0?1:0)):(i==105?2:i==106?-1:i==107?1:0);
    String literal=cmd<0?"(0 - 1)":Integer.toString(cmd);
    main.append(name+".send("+literal+");\n");
    count=cmd==1?0:cmd==0?Math.min(100,count+1):count;
    expected.add(Integer.toString(count));
   }
   main.append(name+".send(9);\nawait "+name+".get_done();\n");
  }
  main.append("return;\n}\n");
  ByteArrayOutputStream output=new ByteArrayOutputStream();
  try(Context context=Context.newBuilder(OresLanguage.ID).allowAllAccess(false).out(output).build()){
   context.eval(Source.newBuilder(OresLanguage.ID,actor+main,"mobile-actor-counter.atto").mimeType(OresLanguage.MIME_TYPE).buildLiteral());
  }
  assertEquals(expected,output.toString(StandardCharsets.UTF_8).lines().map(String::trim).toList());
  assertEquals(224,expected.size());
  System.out.println("MOBILE_JAVA_ACTOR_COUNTER_PASS 224");
 }
}
