// Compare generated asset data. Three allocates fresh object/material UUIDs on each
// build, so comparing its raw scene JSON would reject deterministic models.
function attributeSnapshot(attribute) {
  const array = attribute?.array ?? attribute?.data?.array;
  if (!array) return null;
  return {
    type: array.constructor.name,
    values: array.slice(),
    itemSize: attribute.itemSize,
    count: attribute.count,
    normalized: attribute.normalized,
    stride: attribute.data?.stride,
    offset: attribute.offset,
    divisor: attribute.meshPerAttribute ?? attribute.data?.meshPerAttribute,
  };
}

function attributeMap(attributes, snapshot) {
  return Object.fromEntries(Object.entries(attributes).map(([name, value]) => [name, snapshot(value)]));
}

function geometrySnapshot(geometry) {
  return {
    index: attributeSnapshot(geometry.index),
    attributes: attributeMap(geometry.attributes, attributeSnapshot),
    morphAttributes: attributeMap(geometry.morphAttributes, (attrs) => attrs.map(attributeSnapshot)),
    morphTargetsRelative: geometry.morphTargetsRelative,
    groups: geometry.groups.map((group) => ({ ...group })),
    drawRange: { ...geometry.drawRange },
  };
}

function materialSnapshot(material) {
  if (Array.isArray(material)) return material.map(materialSnapshot);
  if (!material) return null;
  const { uuid, metadata, textures = [], images = [], ...values } = material.toJSON();
  const ids = new Map([
    ...textures.map((texture, i) => [texture.uuid, `texture:${i}`]),
    ...images.map((image, i) => [image.uuid, `image:${i}`]),
  ]);
  const normalize = (value) => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
    }
    return typeof value === 'string' && ids.has(value) ? ids.get(value) : value;
  };
  const stripResourceMetadata = ({ uuid, metadata, ...data }) => normalize(data);
  return { values: normalize(values), textures: textures.map(stripResourceMetadata), images: images.map(stripResourceMetadata) };
}

export function snapshotAsset(object) {
  return {
    type: object.type,
    name: object.name,
    visible: object.visible,
    castShadow: object.castShadow,
    receiveShadow: object.receiveShadow,
    layers: object.layers.mask,
    renderOrder: object.renderOrder,
    position: object.position.toArray(),
    quaternion: object.quaternion.toArray(),
    scale: object.scale.toArray(),
    matrix: object.matrix.toArray(),
    geometry: object.geometry ? geometrySnapshot(object.geometry) : null,
    material: materialSnapshot(object.material),
    instances: object.isInstancedMesh ? {
      count: object.count,
      matrices: attributeSnapshot(object.instanceMatrix),
      colors: attributeSnapshot(object.instanceColor),
    } : null,
    morphWeights: object.morphTargetInfluences?.slice(),
    children: object.children.map(snapshotAsset),
  };
}
