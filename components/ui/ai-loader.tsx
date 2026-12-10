"use client";

const loaderStyles = `
.loader-wrapper {
  color: #fff;
  -webkit-user-select: none;
  user-select: none;
  background-color: transparent;
  border-radius: 50%;
  justify-content: center;
  align-items: center;
  width: 180px;
  height: 180px;
  font-family: Inter, system-ui, sans-serif;
  font-size: 1.2em;
  font-weight: 300;
  display: flex;
  position: relative;
}
.loader {
  aspect-ratio: 1;
  z-index: 0;
  background-color: transparent;
  border-radius: 50%;
  width: 100%;
  animation: 2s linear infinite loader-rotate;
  position: absolute;
  top: 0;
  left: 0;
}
@keyframes loader-rotate {
  0% {
    transform: rotate(90deg);
    box-shadow: inset 0 10px 20px #fff, inset 0 20px 30px #ad5fff, inset 0 60px 60px #471eec;
  }
  50% {
    transform: rotate(270deg);
    box-shadow: inset 0 10px 20px #fff, inset 0 20px 10px #d60a47, inset 0 40px 60px #311e80;
  }
  to {
    transform: rotate(450deg);
    box-shadow: inset 0 10px 20px #fff, inset 0 20px 30px #ad5fff, inset 0 60px 60px #471eec;
  }
}
.loader-letter {
  opacity: 0.4;
  z-index: 1;
  border: none;
  border-radius: 50ch;
  animation: 2s infinite loader-letter-anim;
  display: inline-block;
  transform: translateY(0);
}
@keyframes loader-letter-anim {
  0%, to { opacity: 0.4; transform: translateY(0); }
  20% { opacity: 1; transform: scale(1.15); }
  40% { opacity: 0.7; transform: translateY(0); }
}
`;

export const Component = ({
  label = "Generating",
  subtitle,
}: {
  label?: string;
  subtitle?: string;
}) => {
  const letters = label.split("");
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <style>{loaderStyles}</style>
      <div className="loader-wrapper">
        {letters.map((ch, idx) => (
          <span
            key={idx}
            className="loader-letter"
            style={{ animationDelay: `${(idx * 0.1).toFixed(1)}s` }}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
        <div className="loader" />
      </div>
      {subtitle && (
        <p className="text-xs sm:text-sm text-indigo-200/85 tracking-wide text-center max-w-xs">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default Component;
