/**
 * A damped spring as a CSS `linear()` easing, so the Web Animations API can play a spring with no library.
 * A damping ratio of 0.8 overshoots by about 1.5 %, then settles.
 */
export function spring(duration: number, damping = 0.8, points = 48): { easing: string; duration: number } {
  // The envelope falls to 0.1 % at the end of the duration.
  const omega = Math.log(1000) / (damping * (duration / 1000));
  const damped = omega * Math.sqrt(1 - damping * damping);

  const values = Array.from({ length: points + 1 }, (_, index) => {
    if (index === points) {
      return 1;
    }

    const t = (index / points) * (duration / 1000);
    const value = 1 - Math.exp(-damping * omega * t) * (Math.cos(damped * t) + ((damping * omega) / damped) * Math.sin(damped * t));

    return Math.round(value * 10000) / 10000;
  });

  return { easing: `linear(${values.join(', ')})`, duration };
}
