import React, { useEffect, useState } from "react";
import { Scaffold, AppBar, Column, Row, Text, Container, SingleChildScrollView } from "fuickjs";

// [临时] DSL 体积基准页：无需点击，自动按档位切换列表长度，每档产生一次 DSL 更新。
// 每个条目约 6 个节点，档位覆盖从几十字节到数百 KB 的 payload。
// 测完即删（不提交）。

const SIZES = [2, 10, 30, 80, 200, 500, 1000];
const STEP_MS = 1500;
const ROUNDS = 3;

const ITEM_COUNT_KEY = "__bench_items__";

export default function DslBenchDemoPage() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const total = SIZES.length * ROUNDS;
    const timer = setInterval(() => {
      setStep((s) => (s + 1 < total ? s + 1 : s));
    }, STEP_MS);
    return () => clearInterval(timer);
  }, []);

  const count = SIZES[step % SIZES.length];
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <Scaffold>
      <AppBar title="DSL 体积基准" />
      <SingleChildScrollView>
        <Column crossAxisAlignment="start">
          <Text text={`step=${step} items=${count}`} fontSize={14} />
          {items.map((i) => (
            <Container
              key={`${ITEM_COUNT_KEY}${i}`}
              padding={8}
              margin={{ top: 4 }}
              decoration={{ color: "#FFFFFF", borderRadius: 6, border: { color: "#1E88E5", width: 1 } }}
            >
              <Column crossAxisAlignment="start">
                <Text text={`条目 ${i + 1}`} fontSize={13} fontWeight="bold" />
                <Row>
                  <Text text={`值 ${i * 3}`} fontSize={12} color="#616161" />
                  <Text text={`标签 ${i % 7}`} fontSize={12} color="#8E24AA" />
                </Row>
              </Column>
            </Container>
          ))}
        </Column>
      </SingleChildScrollView>
    </Scaffold>
  );
}
