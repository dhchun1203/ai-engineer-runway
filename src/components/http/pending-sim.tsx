// 아직 만들지 않은 시뮬레이터, 그림 자리. 각 편의 시각화가 완성되면 이 자리를 실제 부품으로 바꾼다.
export function PendingSim({ name }: { name: string }) {
  return (
    <div data-figure className="not-prose panel my-6 p-4 text-label text-badge-neutral-text dark:text-badge-neutral-text-dark">
      준비 중인 그림: {name}
    </div>
  );
}
