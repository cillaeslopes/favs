// Stands in for asset files Jest can't load from node_modules (e.g. lucide-static's icon font):
// Metro turns an asset `require` into a number, and tests never read the asset itself.
module.exports = 1;
