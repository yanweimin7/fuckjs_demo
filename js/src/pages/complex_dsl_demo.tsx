import React, { useState } from "react";
import {
  Scaffold,
  AppBar,
  Column,
  Row,
  Text,
  Container,
  Padding,
  SizedBox,
  SingleChildScrollView,
  ListView,
  Wrap,
  Expanded,
  Button,
  Icon,
  Divider,
} from "fuickjs";

// 复杂页面：用于测 DSL 解码/渲染耗时。
// 结构特点：多层嵌套（Column > Row > Container > Column ...）、大量叶子节点、
// 一个 shrinkWrap 长列表、一个会频繁 UPDATE 的计数器。

const PALETTE = ["#E3F2FD", "#F3E5F5", "#FFF3E0", "#E8F5E9", "#FCE4EC", "#E0F7FA"];
const ACCENTS = ["#1E88E5", "#8E24AA", "#FB8C00", "#43A047", "#D81B60", "#00ACC1"];
const TAGS = ["Flutter", "QuickJS", "React", "DSL", "Patch", "Widget", "Isolate", "Bundle", "Theme", "Layout"];

type Section = { id: number; title: string; subtitle: string; metrics: number[] };

const SECTIONS: Section[] = Array.from({ length: 80 }, (_, i) => ({
  id: i,
  title: `模块 ${i + 1}`,
  subtitle: `第 ${i + 1} 组嵌套卡片，包含指标与标签`,
  metrics: Array.from({ length: 6 }, (_, j) => (i * 7 + j * 13) % 97),
}));

const LIST_ITEMS = Array.from({ length: 200 }, (_, i) => ({
  id: i,
  name: `条目 ${i + 1}`,
  desc: `这是第 ${i + 1} 个列表条目的描述文字，用来增加文本节点数量`,
}));

function MetricCell({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <Expanded>
      <Container
        padding={8}
        margin={{ left: 4, right: 4 }}
        decoration={{ color: "#FFFFFF", borderRadius: 8, border: { color: accent, width: 1 } }}
      >
        <Column crossAxisAlignment="start">
          <Text text={label} fontSize={11} color="#757575" />
          <SizedBox height={4} />
          <Row>
            <Text text={String(value)} fontSize={16} fontWeight="bold" color={accent} />
            <Icon name="star" size={12} color={accent} />
          </Row>
        </Column>
      </Container>
    </Expanded>
  );
}

function SectionCard({ section, index }: { section: Section; index: number }) {
  const bg = PALETTE[index % PALETTE.length];
  const accent = ACCENTS[index % ACCENTS.length];
  return (
    <Padding padding={{ bottom: 12 }}>
      <Container padding={12} decoration={{ color: bg, borderRadius: 12 }}>
        <Column crossAxisAlignment="stretch">
          <Row>
            <Container
              width={28}
              height={28}
              decoration={{ color: accent, borderRadius: 14 }}
              alignment="center"
            >
              <Text text={String(index + 1)} fontSize={12} color="#FFFFFF" fontWeight="bold" />
            </Container>
            <SizedBox width={8} />
            <Expanded>
              <Column crossAxisAlignment="start">
                <Text text={section.title} fontSize={15} fontWeight="bold" />
                <Text text={section.subtitle} fontSize={11} color="#616161" />
              </Column>
            </Expanded>
          </Row>
          <SizedBox height={10} />
          <Row>
            {section.metrics.slice(0, 3).map((v, j) => (
              <MetricCell key={`a-${j}`} label={`指标 ${j + 1}`} value={v} accent={accent} />
            ))}
          </Row>
          <SizedBox height={6} />
          <Row>
            {section.metrics.slice(3).map((v, j) => (
              <MetricCell key={`b-${j}`} label={`指标 ${j + 4}`} value={v} accent={accent} />
            ))}
          </Row>
          <SizedBox height={10} />
          <Wrap spacing={6} runSpacing={6}>
            {TAGS.map((tag, t) => (
              <Container
                key={`${section.id}-${tag}`}
                padding={{ left: 8, right: 8, top: 3, bottom: 3 }}
                decoration={{ color: "#FFFFFF", borderRadius: 10, border: { color: accent, width: 1 } }}
              >
                <Text text={`#${tag}${t + index}`} fontSize={10} color={accent} />
              </Container>
            ))}
          </Wrap>
        </Column>
      </Container>
    </Padding>
  );
}

export default function ComplexDslDemoPage() {
  const [count, setCount] = useState(0);

  return (
    <Scaffold appBar={<AppBar title={<Text text="复杂 DSL 测试页" />} />}>
      <SingleChildScrollView>
        <Padding padding={{ all: 12 }}>
          <Column crossAxisAlignment="stretch">
            <Container padding={12} decoration={{ color: "#FFFFFF", borderRadius: 12 }}>
              <Column crossAxisAlignment="start">
                <Text text="计数器（点击会触发 UPDATE）" fontSize={14} fontWeight="bold" />
                <SizedBox height={8} />
                <Row>
                  <Text text={`count = ${count}`} fontSize={18} color="#1E88E5" />
                  <SizedBox width={12} />
                  <Button text="+1" onTap={() => setCount(count + 1)} />
                  <SizedBox width={8} />
                  <Button text="重置" onTap={() => setCount(0)} />
                </Row>
              </Column>
            </Container>

            <SizedBox height={12} />

            {SECTIONS.map((section, index) => (
              <SectionCard key={section.id} section={section} index={index} />
            ))}

            <Divider height={1} color="#E0E0E0" />
            <SizedBox height={12} />

            <Container padding={12} decoration={{ color: "#FFFFFF", borderRadius: 12 }}>
              <Column crossAxisAlignment="start">
                <Text text="长列表（shrinkWrap，60 项）" fontSize={14} fontWeight="bold" />
                <SizedBox height={8} />
                <ListView shrinkWrap>
                  {LIST_ITEMS.map((item) => (
                    <Padding key={item.id} padding={{ bottom: 8 }}>
                      <Container padding={10} decoration={{ color: PALETTE[item.id % PALETTE.length], borderRadius: 8 }}>
                        <Row>
                          <Icon name="list" size={16} color="#616161" />
                          <SizedBox width={8} />
                          <Expanded>
                            <Column crossAxisAlignment="start">
                              <Text text={item.name} fontSize={13} fontWeight="bold" />
                              <Text text={item.desc} fontSize={11} color="#757575" />
                            </Column>
                          </Expanded>
                        </Row>
                      </Container>
                    </Padding>
                  ))}
                </ListView>
              </Column>
            </Container>
          </Column>
        </Padding>
      </SingleChildScrollView>
    </Scaffold>
  );
}
