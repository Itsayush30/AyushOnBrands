// Shimmer placeholders shown while content is loading (styles: .sk in styles.css).
export const Sk = ({ w, h, r, style }) => <span className="sk" style={{ width: w, height: h, borderRadius: r, ...style }} />;

export function CardSkeletons({ n = 6 }) {
  return Array.from({ length: n }, (_, i) => (
    <div className="card skc" key={i} aria-hidden="true">
      <div className="sk skimg" />
      <div className="cb">
        <Sk w="38%" h={22} r={99} style={{ marginBottom: 12 }} />
        <Sk w="92%" h={22} style={{ marginBottom: 8 }} />
        <Sk w="64%" h={22} style={{ marginBottom: 16 }} />
        <Sk w="100%" h={14} style={{ marginBottom: 6 }} />
        <Sk w="80%" h={14} style={{ marginBottom: 14 }} />
        <Sk w="45%" h={12} />
      </div>
    </div>
  ));
}

export function CatSkeletons({ n = 8 }) {
  return Array.from({ length: n }, (_, i) => (
    <div className="cat" key={i} aria-hidden="true">
      <Sk w="70%" h={22} style={{ marginBottom: 10 }} />
      <Sk w="35%" h={14} />
    </div>
  ));
}

export function CommentSkeletons({ n = 2 }) {
  return Array.from({ length: n }, (_, i) => (
    <div className="c" key={i} aria-hidden="true">
      <Sk w="30%" h={16} style={{ marginBottom: 10 }} />
      <Sk w="100%" h={13} style={{ marginBottom: 6 }} />
      <Sk w="70%" h={13} />
    </div>
  ));
}

export function PostSkeleton() {
  return (
    <div className="art" aria-busy="true" aria-label="Loading article" aria-live="polite">
      <Sk w={110} h={16} style={{ marginBottom: 22 }} />
      <Sk w="90%" h={38} style={{ marginBottom: 12 }} />
      <Sk w="60%" h={38} style={{ marginBottom: 18 }} />
      <Sk w={130} h={24} r={99} style={{ marginBottom: 18 }} />
      <div className="by">
        <span className="sk" style={{ width: 44, height: 44, borderRadius: '50%' }} />
        <div style={{ flex: 1 }}><Sk w={150} h={16} style={{ marginBottom: 6 }} /><Sk w={220} h={12} /></div>
      </div>
      <div className="sk skcover" />
      {[100, 96, 100, 88, 100, 94, 70].map((w, i) => <Sk key={i} w={`${w}%`} h={16} style={{ marginBottom: 12 }} />)}
    </div>
  );
}
